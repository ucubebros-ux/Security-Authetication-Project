# SafeVault Setup and Deployment Guide

## Quick Start

### Prerequisites
- Node.js (v14 or higher) - [Download](https://nodejs.org/)
- npm (comes with Node.js)
- Git (for cloning repository)

### Rapid Setup (5 minutes)

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/SafeVault.git
   cd SafeVault
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Access the application**
   - Open http://localhost:3000 in your browser
   - Register a new account or login

---

## Detailed Installation Guide

### Windows Installation

1. **Install Node.js**
   - Download from nodejs.org
   - Run the installer
   - Accept default settings
   - Restart your computer

2. **Verify Installation**
   ```bash
   node --version
   npm --version
   ```

3. **Clone Repository**
   ```bash
   # Using Git Bash
   git clone https://github.com/yourusername/SafeVault.git
   cd SafeVault
   ```

4. **Install Dependencies**
   ```bash
   npm install
   ```

5. **Configure Environment**
   ```bash
   # Edit .env file with your settings
   copy .env.example .env
   notepad .env
   ```

6. **Run Tests**
   ```bash
   npm test
   ```

7. **Start Application**
   ```bash
   npm start
   ```

### macOS Installation

1. **Install Node.js (using Homebrew)**
   ```bash
   brew install node
   ```

2. **Verify Installation**
   ```bash
   node --version
   npm --version
   ```

3. **Clone Repository**
   ```bash
   git clone https://github.com/yourusername/SafeVault.git
   cd SafeVault
   ```

4. **Install Dependencies**
   ```bash
   npm install
   ```

5. **Configure Environment**
   ```bash
   cp .env.example .env
   nano .env  # or use your preferred editor
   ```

6. **Run Tests**
   ```bash
   npm test
   ```

7. **Start Application**
   ```bash
   npm start
   ```

### Linux Installation (Ubuntu/Debian)

1. **Install Node.js**
   ```bash
   curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

2. **Verify Installation**
   ```bash
   node --version
   npm --version
   ```

3. **Clone Repository**
   ```bash
   git clone https://github.com/yourusername/SafeVault.git
   cd SafeVault
   ```

4. **Install Dependencies**
   ```bash
   npm install
   ```

5. **Configure Environment**
   ```bash
   cp .env.example .env
   nano .env  # or use vi/vim
   ```

6. **Run Tests**
   ```bash
   npm test
   ```

7. **Start Application**
   ```bash
   npm start
   ```

---

## Configuration

### Environment Variables

Edit `.env` file with the following variables:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_PATH=./database/safevault.db

# Security Configuration
JWT_SECRET=change-this-to-a-strong-random-string-in-production
SESSION_SECRET=change-this-to-a-strong-random-string-in-production
```

### Production Configuration

```env
# Server Configuration
PORT=443
NODE_ENV=production

# Database Configuration
DB_PATH=/var/lib/safevault/safevault.db

# Security Configuration
JWT_SECRET=generate-with-openssl-rand-base64-32
SESSION_SECRET=generate-with-openssl-rand-base64-32

# Optional: HTTPS Configuration
SSL_CERT=/etc/ssl/certs/safevault.crt
SSL_KEY=/etc/ssl/private/safevault.key
```

### Generate Strong Secrets

On Linux/macOS:
```bash
openssl rand -base64 32
```

On Windows (PowerShell):
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object {[byte](Get-Random -Maximum 256)}))
```

---

## Development Setup

### Running in Development Mode

```bash
npm run dev
```

This uses `nodemon` which auto-restarts the server when you make changes.

### Using VS Code Debugger

1. **Install Debugger for Chrome extension**
   - Open VS Code
   - Go to Extensions
   - Search for "Debugger for Chrome"
   - Click Install

2. **Create `.vscode/launch.json`**
   ```json
   {
     "version": "0.2.0",
     "configurations": [
       {
         "type": "node",
         "request": "launch",
         "name": "Launch Program",
         "program": "${workspaceFolder}/src/app.js"
       }
     ]
   }
   ```

3. **Start Debugging**
   - Press F5 or click Debug > Start Debugging
   - Set breakpoints in your code
   - Step through execution

---

## Testing

### Run All Tests
```bash
npm test
```

### Run Specific Test Suite
```bash
# Activity 1 Tests
npx mocha tests/Activity1.test.js

# Activity 2 Tests
npx mocha tests/Activity2.test.js

# Activity 3 Tests
npx mocha tests/Activity3.test.js
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Test Coverage
```bash
npx mocha --reporter json > coverage/results.json
```

---

## Database Management

### Initialize Database

The database is initialized automatically on first run. To reset the database:

1. **Stop the server**
   ```bash
   Ctrl+C
   ```

2. **Delete the database file**
   ```bash
   rm database/safevault.db
   ```

3. **Restart the server**
   ```bash
   npm start
   ```

### Manual Database Setup

To manually initialize the database:

```bash
sqlite3 database/safevault.db < database/schema.sql
```

### Database Inspection

```bash
# Open SQLite interactive shell
sqlite3 database/safevault.db

# List tables
.tables

# Show table schema
.schema users

# Query data
SELECT * FROM users;

# Exit
.quit
```

---

## Deployment

### Deploying to Heroku

1. **Create Heroku Account**
   - Go to heroku.com
   - Sign up for free account

2. **Install Heroku CLI**
   ```bash
   # macOS
   brew tap heroku/brew && brew install heroku

   # Windows
   Download from https://devcenter.heroku.com/articles/heroku-cli

   # Linux
   curl https://cli-assets.heroku.com/install.sh | sh
   ```

3. **Initialize Heroku App**
   ```bash
   heroku login
   heroku create your-app-name
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

5. **View Logs**
   ```bash
   heroku logs --tail
   ```

### Deploying to AWS EC2

1. **Create EC2 Instance**
   - AWS Console → EC2 → Instances → Launch Instance
   - Select Ubuntu 20.04 LTS
   - Choose instance type (t2.micro for free tier)
   - Configure security groups

2. **SSH into Instance**
   ```bash
   ssh -i your-key.pem ubuntu@your-instance-ip
   ```

3. **Install Node.js**
   ```bash
   curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

4. **Clone and Setup**
   ```bash
   git clone https://github.com/yourusername/SafeVault.git
   cd SafeVault
   npm install
   cp .env.example .env
   ```

5. **Configure Environment**
   ```bash
   nano .env  # Set production values
   ```

6. **Use PM2 for Process Management**
   ```bash
   sudo npm install -g pm2
   pm2 start src/app.js --name "safevault"
   pm2 startup
   pm2 save
   ```

7. **Setup Nginx Reverse Proxy**
   ```bash
   sudo apt-get install -y nginx
   ```

   Edit `/etc/nginx/sites-available/default`:
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

   Restart Nginx:
   ```bash
   sudo systemctl restart nginx
   ```

8. **Setup HTTPS with Let's Encrypt**
   ```bash
   sudo apt-get install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

### Deploying to Docker

1. **Create Dockerfile**
   ```dockerfile
   FROM node:16-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --only=production
   COPY . .
   EXPOSE 3000
   CMD ["npm", "start"]
   ```

2. **Create .dockerignore**
   ```
   node_modules
   npm-debug.log
   .git
   .gitignore
   README.md
   .env
   database/*.db
   coverage
   ```

3. **Build and Run**
   ```bash
   # Build image
   docker build -t safevault:latest .

   # Run container
   docker run -d -p 3000:3000 --name safevault \
     -e PORT=3000 \
     -e NODE_ENV=production \
     -e JWT_SECRET=your-secret \
     safevault:latest
   ```

---

## Performance Optimization

### Enable Caching
```javascript
app.use(express.static('public', {
    maxAge: '1d',
    etag: false
}));
```

### Enable Compression
```bash
npm install compression
```

Add to app.js:
```javascript
const compression = require('compression');
app.use(compression());
```

### Database Connection Pooling
```javascript
// In Database.js
const pool = new Pool({
    max: 10,
    idleTimeoutMillis: 30000
});
```

---

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

### Database Lock Error
```bash
# Ensure only one instance is running
pkill -f "node src/app.js"
```

### JWT Secret Not Set
```bash
# Check environment variables
echo $JWT_SECRET

# Set in .env file
JWT_SECRET=your-secret-here
```

### Module Not Found
```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

---

## Maintenance

### Backup Database
```bash
cp database/safevault.db database/safevault.db.backup
```

### Update Dependencies
```bash
npm outdated  # Check for updates
npm update    # Update all packages
npm audit     # Check for vulnerabilities
```

### Clean Logs (Linux)
```bash
# Archive old logs
gzip application.log

# Remove old archives
find . -name "*.log.gz" -mtime +30 -delete
```

---

## Security Hardening for Production

### 1. Enable HTTPS
```bash
# Use Let's Encrypt certificates
sudo apt-get install certbot
```

### 2. Set Secure Environment
```env
NODE_ENV=production
```

### 3. Use Strong Secrets
```bash
# Generate with minimum 32 characters
openssl rand -base64 32
```

### 4. Enable Security Headers
Already configured with Helmet.js in app.js

### 5. Setup Firewall
```bash
# Allow only necessary ports
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
```

### 6. Regular Updates
```bash
# Keep system packages updated
sudo apt-get update && sudo apt-get upgrade
```

---

## Getting Help

- Check [README.md](../README.md) for overview
- See [SECURITY.md](./SECURITY.md) for security details
- View [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
- Run tests to verify setup: `npm test`

---

**Last Updated**: 2026-04-27
**Status**: ✅ Production-ready
