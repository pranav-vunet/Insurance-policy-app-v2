# Setup Instructions for GitHub

## Initial Git Setup

### 1. Initialize Git Repository

```bash
cd "G:\My Drive\Projects\InsuranceApp"
git init
```

### 2. Add All Files

```bash
git add .
```

### 3. Create Initial Commit

```bash
git commit -m "Initial commit: Insurance Policy Issuance Application with 7-step journey, retry mechanism, and comprehensive logging"
```

## Pushing to GitHub

### Option A: Create Repository on GitHub First (Recommended)

1. Go to https://github.com/new
2. Create a new repository (e.g., `insurance-policy-app`)
3. **Do NOT** initialize with README, .gitignore, or license
4. Copy the repository URL (e.g., `https://github.com/yourusername/insurance-policy-app.git`)

Then run:
```bash
git remote add origin https://github.com/yourusername/insurance-policy-app.git
git branch -M main
git push -u origin main
```

### Option B: Push to Existing Repository

```bash
git remote add origin <your-repository-url>
git branch -M main
git push -u origin main
```

## Verify Files Are Tracked

Check what will be committed:
```bash
git status
```

Files that should be **included**:
- ✅ `README.md`
- ✅ `.gitignore`
- ✅ `backend/src/**/*.js`
- ✅ `backend/package.json`
- ✅ `frontend/src/**/*`
- ✅ `frontend/package.json`
- ✅ `frontend/index.html`
- ✅ `frontend/vite.config.js`
- ✅ `.env.example`

Files that should be **excluded** (by .gitignore):
- ❌ `node_modules/`
- ❌ `backend/logs/` (log files)
- ❌ `.env` (actual environment variables)
- ❌ `dist/` or `build/`

## GitHub Repository Settings

### Recommended Repository Description
```
Insurance Policy Issuance demo app with 7-step journey, comprehensive logging, retry mechanisms, and business journey observability features.
```

### Recommended Topics/Tags
- `insurance`
- `nodejs`
- `react`
- `winston-logger`
- `journey-observability`
- `retry-mechanism`
- `demo-application`

## Cloning and Running (For New Users)

Share these steps with others who want to run your app:

```bash
# Clone
git clone <your-repository-url>
cd InsuranceApp

# Install Backend
cd backend
npm install
cd ..

# Install Frontend
cd frontend
npm install
cd ..

# Run Backend (Terminal 1)
cd backend
node src/server.js

# Run Frontend (Terminal 2)
cd frontend
npm run dev
```

## Updating Repository

After making changes:
```bash
git add .
git commit -m "Your descriptive commit message"
git push
```

## Branch Strategy (Optional)

For collaborative work:
```bash
# Create feature branch
git checkout -b feature/your-feature-name

# Make changes and commit
git add .
git commit -m "Add feature description"

# Push feature branch
git push -u origin feature/your-feature-name

# Merge to main (after review)
git checkout main
git merge feature/your-feature-name
git push
```

## Troubleshooting

### Large Files Warning
If you get warnings about large files (e.g., `node_modules`), ensure `.gitignore` is properly configured:
```bash
git rm -r --cached node_modules
git commit -m "Remove node_modules from tracking"
```

### Authentication Issues
For HTTPS repositories, you may need to:
1. Use a Personal Access Token (PAT) instead of password
2. Or set up SSH keys: https://docs.github.com/en/authentication/connecting-to-github-with-ssh

### Verify Remote
```bash
git remote -v
```

## Next Steps

1. Add GitHub Actions for CI/CD (optional)
2. Create issues for enhancements
3. Add contributing guidelines
4. Set up branch protection rules
