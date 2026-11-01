# GitHub Pages deployment is no longer supported

The trivia application now requires its Express server and PostgreSQL database for authentication, roles, answers, and saved quiz data. GitHub Pages serves only static files, so it cannot run this version securely.

Use the Replit deployment configuration for the application. The GitHub Actions workflow in this repository now validates the build only; it does not publish a static copy.

If GitHub Pages was previously enabled in repository settings, disable it there to avoid continuing to serve the old browser-only version. Existing data in visitors' browsers is not automatically imported into the server database.
