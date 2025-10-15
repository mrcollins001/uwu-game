# X OAuth Backend

A secure Node.js backend for handling X (Twitter) OAuth 2.0 authentication with PKCE support.

## 🚀 Features

- **OAuth 2.0 with PKCE**: Secure authentication flow
- **Token Management**: Access and refresh token handling
- **User Info**: Fetch authenticated user details
- **Security**: State validation, PKCE challenges, secure token exchange
- **Beautiful UI**: Success/error pages with UWU theme
- **CORS Support**: Configured for development and production

## 📋 Prerequisites

- Node.js 16+ installed
- X Developer Account with API access
- X App with OAuth 2.0 enabled

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
# Copy the example file
cp env.example .env
```

Edit `.env` with your X API credentials:

```env
# X (Twitter) API Configuration
X_CLIENT_ID=your_actual_client_id_here
X_CLIENT_SECRET=your_actual_client_secret_here
X_REDIRECT_URI=http://localhost:3000/callback

# Server Configuration
PORT=3000
NODE_ENV=development

# Security
SESSION_SECRET=your_random_secret_here
```

### 3. Get X API Credentials

1. Go to [developer.twitter.com](https://developer.twitter.com)
2. Sign in and create a new app
3. Enable OAuth 2.0 in app settings
4. Set callback URL to: `http://localhost:3000/callback`
5. Copy your Client ID and Client Secret

### 4. Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3000`

## 🔐 OAuth Flow

### Frontend Integration

Update your frontend `index.html` to use the backend:

```javascript
// Replace the initiateXOAuth method
async initiateXOAuth() {
    try {
        // Get OAuth URL from backend
        const response = await fetch('/api/x/oauth/initiate');
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        // Store PKCE verifier for later
        localStorage.setItem('x_pkce_verifier', data.codeVerifier);
        localStorage.setItem('x_oauth_state', data.state);
        
        // Redirect to X authorization
        window.location.href = data.authUrl;
        
    } catch (error) {
        this.showMessage('Failed to initiate OAuth: ' + error.message, 'error');
    }
}
```

### OAuth Callback Handling

The backend automatically handles the OAuth callback at `/callback` and provides:

- **Success Page**: Beautiful success page with user info
- **Token Storage**: Tokens stored in localStorage (demo only)
- **Error Handling**: Graceful error pages

## 📡 API Endpoints

### OAuth Endpoints

- `GET /api/x/oauth/initiate` - Start OAuth flow
- `GET /callback` - OAuth callback (handles redirect)
- `POST /api/x/oauth/callback` - Token exchange API
- `POST /api/x/oauth/refresh` - Refresh access token

### Utility Endpoints

- `GET /api/health` - Server health check
- `GET /` - Serve frontend

## 🔒 Security Features

- **PKCE (Proof Key for Code Exchange)**: Prevents authorization code interception
- **State Validation**: CSRF protection
- **Secure Token Exchange**: Server-side token handling
- **CORS Configuration**: Restricted origins
- **Environment Variables**: Secure credential storage

## 🎨 Customization

### Styling

The success/error pages use the UWU theme. Customize colors in `server.js`:

```javascript
// Success page background
background: linear-gradient(135deg, #ff69b4 0%, #da70d6 50%, #8a2be2 100%);

// Error page background  
background: linear-gradient(135deg, #e0245e 0%, #ff6b6b 100%);
```

### Scopes

Modify OAuth scopes in `server.js`:

```javascript
authUrl.searchParams.set('scope', 'tweet.read users.read offline.access');
```

Available scopes:
- `tweet.read` - Read tweets
- `tweet.write` - Post tweets
- `users.read` - Read user profiles
- `offline.access` - Refresh tokens
- `dm.read` - Read DMs
- `dm.write` - Send DMs

## 🚀 Production Deployment

### Environment Variables

```env
NODE_ENV=production
PORT=3000
X_CLIENT_ID=your_production_client_id
X_CLIENT_SECRET=your_production_client_secret
X_REDIRECT_URI=https://yourdomain.com/callback
SESSION_SECRET=very_long_random_secret
```

### Security Considerations

- Use HTTPS in production
- Store tokens in secure database/Redis
- Implement rate limiting
- Add request validation
- Use environment-specific CORS origins

### Deployment Options

- **Heroku**: Easy deployment with environment variables
- **Vercel**: Serverless deployment
- **AWS/DigitalOcean**: VPS deployment
- **Docker**: Containerized deployment

## 🐛 Troubleshooting

### Common Issues

1. **"X Client ID not configured"**
   - Check your `.env` file
   - Ensure `X_CLIENT_ID` is set correctly

2. **CORS errors**
   - Verify CORS origins in `server.js`
   - Check frontend URL matches allowed origins

3. **OAuth callback fails**
   - Verify callback URL in X app settings
   - Check redirect URI matches exactly

4. **Token exchange fails**
   - Ensure PKCE is enabled in X app
   - Check client secret is correct

### Debug Mode

Enable debug logging:

```javascript
// Add to server.js
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});
```

## 📚 Resources

- [X API Documentation](https://developer.twitter.com/en/docs)
- [OAuth 2.0 Specification](https://tools.ietf.org/html/rfc6749)
- [PKCE Specification](https://tools.ietf.org/html/rfc7636)
- [Express.js Documentation](https://expressjs.com/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

---

**Note**: This is a development setup. For production use, implement proper token storage, rate limiting, and security measures.

