# Medical Flashcards - Deployment Guide

## Quick Start

1. **Upload Files**
   - Upload the entire contents of the `public_html` folder to your web hosting's root directory (usually `public_html` or `htdocs`)
   - Upload the `.htaccess` file to your web root directory

2. **Verify Deployment**
   - Visit your website (e.g., `https://yourdomain.com`)
   - The login page should load without any 403 errors
   - The floating Settings button should be visible on all pages

## Key Features Included

- ✅ Fixed authentication flow
- ✅ Working Settings page with contact information
- ✅ Floating Settings button on all pages
- ✅ Clean URLs (works with or without .html extension)
- ✅ Proper .htaccess configuration
- ✅ All static assets optimized for production

## Troubleshooting

- **403 Forbidden Errors**: Ensure your hosting allows .htaccess overrides
- **Settings Button Not Visible**: Clear your browser cache or test in incognito mode
- **Login Issues**: Check browser console for any JavaScript errors

## Support

For additional help, contact:
- Telegram: @kingo700
- GitHub: https://github.com/Da-Rumi

---

**Note**: This is a static deployment. For database changes, you'll need to update the Firebase configuration in the source code and rebuild.
