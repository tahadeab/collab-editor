# Contributing to Collab Editor

Thank you for your interest in contributing to Collab Editor! This document provides guidelines and instructions for contributing.

## Code of Conduct

* Be respectful and inclusive
* Provide constructive feedback
* Focus on what is best for the community
* Show empathy towards other community members

## How to Contribute

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

* **Clear title and description**
* **Steps to reproduce** the behavior
* **Expected behavior**
* **Actual behavior**
* **Screenshots** (if applicable)
* **Environment details** (browser, OS, Node version)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, include:

* **Clear title and description**
* **Use case** - why is this enhancement useful?
* **Possible implementation** approach
* **Alternatives** you've considered

### Pull Requests

1. **Fork the repository** and create your branch from `main`
2. **Make your changes** with clear, descriptive commits
3. **Test your changes** thoroughly
4. **Update documentation** if needed
5. **Ensure code follows** the existing style
6. **Submit a pull request**

### Development Setup

```bash
# Clone your fork
git clone https://github.com/tahadeab/collab-editor.git
cd collab-editor

# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Add your Firebase and Gemini credentials

# Start development server
npm run dev
```

### Coding Standards

* Use **ES6+** features
* Follow **React best practices**
* Write **descriptive variable names**
* Add **comments** for complex logic
* Keep functions **small and focused**
* Use **TailwindCSS** for styling

### Commit Messages

* Use present tense ("Add feature" not "Added feature")
* Use imperative mood ("Move cursor to..." not "Moves cursor to...")
* Limit first line to 72 characters
* Reference issues and pull requests liberally

Example:

```
Add real-time cursor tracking feature

- Implement cursor position sync via Firestore
- Add color-coded cursor indicators
- Fix cursor flicker on rapid updates

Fixes #123
```

### Testing

Before submitting a PR:

```bash
# Build the project
npm run build

# Preview production build
npm run preview

# Test in different browsers
```

## Project Structure

```
src/
├── services/          # firebase.js, gemini.js, localDB.js
├── hooks/             # useIdentity, useDocuments, useAI
├── components/        # Sidebar, Editor, AIChat, VersionHistory, ExportMenu, PresenceIndicators
├── utils/             # avatars.js, export.js
├── App.jsx            # Main layout and routing
├── main.jsx           # Entry point
└── index.css          # Global styles and dark mode utilities
```

## Feature Requests

We use GitHub issues to track feature requests. Before creating a feature request:

1. Check if the feature already exists
2. Check if there's an open issue for it
3. Provide a clear use case

## Questions?

Feel free to open an issue with the `question` label.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
