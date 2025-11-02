# GitHub Setup Instructions

This document provides instructions for setting up this project on GitHub.

## Initial Setup

1. **Create a new repository on GitHub**
   - Go to https://github.com/new
   - Create a new repository (public or private)
   - Do NOT initialize with README, .gitignore, or license (we already have these)

2. **Initialize Git and push to GitHub**
   ```bash
   cd Trustle
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```

## Important Notes

### Environment Variables
- **Never commit `.env` files** - They are excluded via `.gitignore`
- Create a `.env.example` file if you want to document required environment variables
- Use GitHub Secrets for CI/CD if needed

### Firebase Configuration
- The `.firebaserc` file is safe to commit (only contains project ID)
- Ensure your Firebase project settings and credentials are configured via environment variables

### Sensitive Data
- Double-check that no API keys, credentials, or secrets are hardcoded in the source code
- All sensitive configuration should use environment variables

### GitHub Actions (Optional)
If you plan to set up CI/CD, create `.github/workflows/` directory and add workflow files there.

## Next Steps

1. Review all files before committing
2. Ensure all environment variables are set up locally
3. Test the application after cloning on a fresh machine
4. Update README.md with your actual repository URL if needed
