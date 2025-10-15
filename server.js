const express = require('express');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3000'],
    credentials: true
}));
app.use(express.json());
app.use(express.static('.')); // Serve static files from current directory

// X API Configuration
const X_CONFIG = {
    clientId: process.env.X_CLIENT_ID,
    clientSecret: process.env.X_CLIENT_SECRET,
    redirectUri: process.env.X_REDIRECT_URI || 'http://localhost:3000/callback',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
    userInfoUrl: 'https://api.twitter.com/2/users/me'
};

// Store PKCE challenges (in production, use Redis or database)
const pkceChallenges = new Map();

// Generate PKCE code challenge
function generatePKCEChallenge() {
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    return { codeVerifier, codeChallenge };
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// Initiate OAuth flow
app.get('/api/x/oauth/initiate', (req, res) => {
    try {
        if (!X_CONFIG.clientId) {
            return res.status(500).json({ error: 'X Client ID not configured' });
        }

        const { codeVerifier, codeChallenge } = generatePKCEChallenge();
        const state = crypto.randomBytes(16).toString('hex');
        
        // Store PKCE challenge for later verification
        pkceChallenges.set(state, codeVerifier);
        
        // Clean up old challenges (in production, use TTL)
        setTimeout(() => pkceChallenges.delete(state), 600000); // 10 minutes

        const authUrl = new URL('https://twitter.com/i/oauth2/authorize');
        authUrl.searchParams.set('response_type', 'code');
        authUrl.searchParams.set('client_id', X_CONFIG.clientId);
        authUrl.searchParams.set('redirect_uri', X_CONFIG.redirectUri);
        authUrl.searchParams.set('scope', 'tweet.read users.read offline.access');
        authUrl.searchParams.set('state', state);
        authUrl.searchParams.set('code_challenge', codeChallenge);
        authUrl.searchParams.set('code_challenge_method', 'S256');

        res.json({ 
            authUrl: authUrl.toString(),
            state,
            codeVerifier 
        });
    } catch (error) {
        console.error('OAuth initiation error:', error);
        res.status(500).json({ error: 'Failed to initiate OAuth flow' });
    }
});

// OAuth callback endpoint
app.get('/callback', async (req, res) => {
    try {
        const { code, state } = req.query;
        
        if (!code || !state) {
            return res.status(400).json({ error: 'Missing authorization code or state' });
        }

        // Verify state and get PKCE code verifier
        const codeVerifier = pkceChallenges.get(state);
        if (!codeVerifier) {
            return res.status(400).json({ error: 'Invalid or expired state parameter' });
        }

        // Clean up used challenge
        pkceChallenges.delete(state);

        // Exchange code for access token
        const tokenResponse = await axios.post(X_CONFIG.tokenUrl, {
            grant_type: 'authorization_code',
            code,
            redirect_uri: X_CONFIG.redirectUri,
            client_id: X_CONFIG.clientId,
            code_verifier: codeVerifier
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${Buffer.from(`${X_CONFIG.clientId}:${X_CONFIG.clientSecret}`).toString('base64')}`
            }
        });

        const { access_token, refresh_token, expires_in } = tokenResponse.data;

        // Get user info
        const userResponse = await axios.get(X_CONFIG.userInfoUrl, {
            headers: {
                'Authorization': `Bearer ${access_token}`
            }
        });

        // Create success page with tokens (in production, store securely)
        const successHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>X OAuth Success</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            text-align: center; 
            padding: 50px; 
            background: linear-gradient(135deg, #ff69b4 0%, #da70d6 50%, #8a2be2 100%);
            color: white;
            min-height: 100vh;
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .container {
            background: rgba(255,255,255,0.1);
            padding: 40px;
            border-radius: 20px;
            backdrop-filter: blur(20px);
            border: 2px solid rgba(255,255,255,0.3);
        }
        .success-icon { font-size: 60px; margin-bottom: 20px; }
        .token-info { 
            background: rgba(0,0,0,0.3); 
            padding: 20px; 
            border-radius: 10px; 
            margin: 20px 0; 
            font-family: monospace;
            word-break: break-all;
        }
        .back-btn {
            background: rgba(255,255,255,0.2);
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 10px;
            cursor: pointer;
            font-size: 16px;
            margin-top: 20px;
        }
        .back-btn:hover { background: rgba(255,255,255,0.3); }
    </style>
</head>
<body>
    <div class="container">
        <div class="success-icon">✅</div>
        <h1>X OAuth Successful!</h1>
        <p>Welcome, <strong>${userResponse.data.data.username}</strong>!</p>
        
        <div class="token-info">
            <strong>Access Token:</strong><br>
            ${access_token.substring(0, 20)}...<br><br>
            <strong>Expires in:</strong> ${expires_in} seconds<br>
            <strong>User ID:</strong> ${userResponse.data.data.id}
        </div>
        
        <p><em>Tokens are stored in memory for this session only.</em></p>
        <p><em>In production, store these securely on your server.</em></p>
        
        <button class="back-btn" onclick="window.close()">Close Window</button>
    </div>
    
    <script>
        // Send tokens to parent window if in iframe
        if (window.parent !== window) {
            window.parent.postMessage({
                type: 'X_OAUTH_SUCCESS',
                access_token: '${access_token}',
                refresh_token: '${refresh_token}',
                user: ${JSON.stringify(userResponse.data.data)}
            }, '*');
        }
        
        // Store tokens in localStorage for demo purposes
        localStorage.setItem('x_access_token', '${access_token}');
        if ('${refresh_token}') {
            localStorage.setItem('x_refresh_token', '${refresh_token}');
        }
        localStorage.setItem('x_user_info', JSON.stringify(${JSON.stringify(userResponse.data.data)}));
    </script>
</body>
</html>`;

        res.send(successHtml);

    } catch (error) {
        console.error('OAuth callback error:', error);
        
        const errorHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>X OAuth Error</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            text-align: center; 
            padding: 50px; 
            background: linear-gradient(135deg, #e0245e 0%, #ff6b6b 100%);
            color: white;
            min-height: 100vh;
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .container {
            background: rgba(255,255,255,0.1);
            padding: 40px;
            border-radius: 20px;
            backdrop-filter: blur(20px);
            border: 2px solid rgba(255,255,255,0.3);
        }
        .error-icon { font-size: 60px; margin-bottom: 20px; }
        .back-btn {
            background: rgba(255,255,255,0.2);
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 10px;
            cursor: pointer;
            font-size: 16px;
            margin-top: 20px;
        }
        .back-btn:hover { background: rgba(255,255,255,0.3); }
    </style>
</head>
<body>
    <div class="container">
        <div class="error-icon">❌</div>
        <h1>X OAuth Failed</h1>
        <p>Error: ${error.response?.data?.error || error.message}</p>
        <button class="back-btn" onclick="window.close()">Close Window</button>
    </div>
</body>
</html>`;

        res.send(errorHtml);
    }
});

// API endpoint for token exchange (alternative to callback)
app.post('/api/x/oauth/callback', async (req, res) => {
    try {
        const { code, state } = req.body;
        
        if (!code || !state) {
            return res.status(400).json({ error: 'Missing authorization code or state' });
        }

        // Verify state and get PKCE code verifier
        const codeVerifier = pkceChallenges.get(state);
        if (!codeVerifier) {
            return res.status(400).json({ error: 'Invalid or expired state parameter' });
        }

        // Clean up used challenge
        pkceChallenges.delete(state);

        // Exchange code for access token
        const tokenResponse = await axios.post(X_CONFIG.tokenUrl, {
            grant_type: 'authorization_code',
            code,
            redirect_uri: X_CONFIG.redirectUri,
            client_id: X_CONFIG.clientId,
            code_verifier: codeVerifier
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${Buffer.from(`${X_CONFIG.clientId}:${X_CONFIG.clientSecret}`).toString('base64')}`
            }
        });

        const { access_token, refresh_token, expires_in } = tokenResponse.data;

        // Get user info
        const userResponse = await axios.get(X_CONFIG.userInfoUrl, {
            headers: {
                'Authorization': `Bearer ${access_token}`
            }
        });

        res.json({
            success: true,
            access_token,
            refresh_token,
            expires_in,
            user: userResponse.data.data
        });

    } catch (error) {
        console.error('Token exchange error:', error);
        res.status(500).json({ 
            error: 'Failed to exchange authorization code',
            details: error.response?.data || error.message
        });
    }
});

// Refresh token endpoint
app.post('/api/x/oauth/refresh', async (req, res) => {
    try {
        const { refresh_token } = req.body;
        
        if (!refresh_token) {
            return res.status(400).json({ error: 'Missing refresh token' });
        }

        const tokenResponse = await axios.post(X_CONFIG.tokenUrl, {
            grant_type: 'refresh_token',
            refresh_token,
            client_id: X_CONFIG.clientId
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${Buffer.from(`${X_CONFIG.clientId}:${X_CONFIG.clientSecret}`).toString('base64')}`
            }
        });

        const { access_token, refresh_token: new_refresh_token, expires_in } = tokenResponse.data;

        res.json({
            success: true,
            access_token,
            refresh_token: new_refresh_token,
            expires_in
        });

    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(500).json({ 
            error: 'Failed to refresh token',
            details: error.response?.data || error.message
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        x_configured: !!X_CONFIG.clientId
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 X OAuth Backend running on http://localhost:${PORT}`);
    console.log(`📱 Frontend available at http://localhost:${PORT}`);
    
    if (!X_CONFIG.clientId) {
        console.warn('⚠️  X_CLIENT_ID not configured. OAuth will not work.');
        console.warn('   Please set X_CLIENT_ID in your .env file');
    }
    
    if (!X_CONFIG.clientSecret) {
        console.warn('⚠️  X_CLIENT_SECRET not configured. OAuth will not work.');
        console.warn('   Please set X_CLIENT_SECRET in your .env file');
    }
});

