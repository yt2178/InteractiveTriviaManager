# GitHub Pages Deployment Guide

## Problem
GitHub Pages requires `index.html` in the ROOT of the repository, not in a subdirectory.

## Solution: Use `gh-pages` branch

### Step 1: Run these commands in your terminal

```bash
# 1. Make sure you're in the project directory
cd /path/to/your/project

# 2. Build the project
npm run build

# 3. Create a temporary directory with the built files
mkdir -p /tmp/gh-deploy
cp -r dist/public/* /tmp/gh-deploy/
touch /tmp/gh-deploy/.nojekyll

# 4. Create a new "orphan" branch (clean, no history)
cd /tmp/gh-deploy
git init
git remote add origin https://github.com/yt2178/InteractiveTriviaManager.git
git checkout -b gh-pages

# 5. Add all files and commit
git add .
git commit -m "Deploy to GitHub Pages"

# 6. Push to GitHub (force push to replace previous deployment)
git push -f origin gh-pages

# 7. Clean up
cd -
rm -rf /tmp/gh-deploy
```

### Step 2: Configure GitHub Pages settings

1. Go to: https://github.com/yt2178/InteractiveTriviaManager/settings/pages
2. Under **Source**, select: **Deploy from a branch**
3. Select branch: `gh-pages` / `/ (root)`
4. Click **Save**

### Step 3: Wait 2-3 minutes

Your site will be live at:
```
https://yt2178.github.io/InteractiveTriviaManager/
```

---

## Alternative: GitHub Actions (Automatic)

The file `.github/workflows/deploy.yml` is already created in your repo.

If you push this file to GitHub, it will automatically deploy on every push to `main`.

To enable:
1. Push the `.github/workflows/deploy.yml` file to your repo
2. Go to Settings → Pages
3. Change source to **GitHub Actions**
4. The workflow will run automatically

---

## Login Credentials (after deployment)

- **Username:** `admin`
- **Password:** `admin123`
- Role: Super Admin (can create questions, manage users, etc.)
