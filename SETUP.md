# 🚀 Quick Setup Guide

## ⚡ Get Running in 5 Minutes

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure X API
1. Copy environment template:
   ```bash
   cp env.example .env
   ```

2. Edit `.env` with your X API credentials:
   ```env
   X_CLIENT_ID=your_client_id_here
   X_CLIENT_SECRET=your_client_secret_here
   X_REDIRECT_URI=http://localhost:3000/callback
   ```

### 3. Start the Server

**Windows:**
```bash
start.bat
```

**Mac/Linux:**
```bash
chmod +x start.sh
./start.sh
```

**Manual:**
```bash
npm start
```

### 4. Test the Integration

1. Open `http://localhost:3000` in your browser
2. Click "Sign in with X OAuth"
3. Complete X authorization
4. See your success page! 🎉

## 🔑 Get X API Credentials

1. Go to [developer.twitter.com](https://developer.twitter.com)
2. Create a new app
3. Enable OAuth 2.0
4. Set callback URL: `http://localhost:3000/callback`
5. Copy Client ID and Client Secret

## 🐛 Common Issues

- **"Module not found"**: Run `npm install`
- **"X Client ID not configured"**: Check your `.env` file
- **CORS errors**: Ensure frontend runs on allowed origins
- **Port already in use**: Change PORT in `.env` file

## 📱 Frontend Integration

The backend automatically serves your `index.html` file. Just update your frontend to use the backend endpoints:

- **OAuth Initiation**: `GET /api/x/oauth/initiate`
- **Token Exchange**: `POST /api/x/oauth/callback`
- **Token Refresh**: `POST /api/x/oauth/refresh`

## 🎯 Next Steps

- [ ] Get X API credentials
- [ ] Configure `.env` file
- [ ] Test OAuth flow
- [ ] Customize success/error pages
- [ ] Deploy to production

---

**Need help?** Check the full [README.md](README.md) for detailed documentation.

