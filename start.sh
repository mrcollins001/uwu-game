#!/bin/bash

echo "Starting X OAuth Backend..."
echo ""
echo "Make sure you have:"
echo "1. Node.js installed"
echo "2. Dependencies installed (run: npm install)"
echo "3. .env file configured with your X API credentials"
echo ""
echo "Starting server..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Start the server
npm start

