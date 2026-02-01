# ZipConverter - PDF & CSV to ZIP Converter SaaS

A modern, full-stack SaaS application that converts PDF and CSV files into ZIP archives with instant download capability. Built with Node.js, Express, and vanilla JavaScript for optimal performance and SEO.

## 🔬 For Engineers

This project includes **comprehensive logging and instrumentation** to help you understand what happens under the hood:

- 📊 **Real-time Memory Tracking**: See heap usage, RSS, and buffer allocations
- 🌊 **Stream Processing Visualization**: Watch data flow through buffers and streams
- 🗜️ **Compression Analytics**: Track compression ratios, throughput, and performance
- 💾 **File I/O Monitoring**: Observe disk operations and buffer management

**🚀 Start Here**: [QUICK_START.md](./QUICK_START.md) - Get running in 3 minutes!

**Deep Dive**:
- [ENGINEERING_DEEP_DIVE.md](./ENGINEERING_DEEP_DIVE.md) - Understand memory, streams, compression algorithms
- [ARCHITECTURE_FLOW.md](./ARCHITECTURE_FLOW.md) - Visual diagrams of data flow and memory states
- [TESTING_GUIDE.md](./TESTING_GUIDE.md) - Test scenarios to see the logs in action

**🐳 DevOps & Deployment**:
- [DEPLOYMENT_READY.md](./DEPLOYMENT_READY.md) - ⭐ Ready to deploy? Start here!
- [DEVOPS_GUIDE.md](./DEVOPS_GUIDE.md) - Learn DevOps concepts from scratch
- [DOCKER_EXPLAINED.md](./DOCKER_EXPLAINED.md) - Visual Docker guide
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - Step-by-step deployment to free platforms

## Features

- **Multiple File Upload**: Upload up to 10 files simultaneously (PDF and CSV formats)
- **File Preview**: Preview uploaded files before conversion
- **Custom Naming**: Name your ZIP files with custom names
- **Drag & Drop**: Intuitive drag-and-drop interface
- **Real-time Processing**: Fast file conversion with progress feedback
- **Secure**: Automatic file cleanup after download
- **Feedback System**: Built-in feedback button for user queries and suggestions 💬
- **SEO Optimized**: Built with SEO best practices for search engine visibility
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Rate Limited**: Protected against abuse with request limiting
- **No Registration Required**: Use immediately without sign-up

## Tech Stack

- **Backend**: Node.js, Express.js
- **File Processing**: Multer, Archiver
- **Security**: Helmet, CORS, Rate Limiting
- **Frontend**: Vanilla JavaScript, Modern CSS
- **Architecture**: Clean separation of concerns, service-oriented

## Prerequisites

- Node.js >= 18.0.0
- npm or yarn

## Installation

1. Clone the repository:
```bash
cd ZIPConverter
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure your `.env` file:
```env
PORT=3000
NODE_ENV=development
MAX_FILE_SIZE=10485760
MAX_FILES=10
APP_NAME=ZipConverter
APP_URL=http://localhost:3000
```

5. Create required directories:
```bash
mkdir uploads temp
```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The application will be available at `http://localhost:3000`

## API Endpoints

### Health Check
```
GET /api/health
```

### Upload Files (Preview)
```
POST /api/upload
Content-Type: multipart/form-data
Body: files[] (multiple files)
```

### Convert to ZIP
```
POST /api/convert
Content-Type: multipart/form-data
Body:
  - files[] (multiple files)
  - zipName (optional custom name)
```

### Download ZIP
```
GET /api/download/:fileName
```

## Project Structure

```
ZIPConverter/
├── src/
│   ├── config/
│   │   └── config.js          # Application configuration
│   ├── middleware/
│   │   ├── upload.js          # File upload middleware
│   │   └── errorHandler.js   # Error handling
│   ├── routes/
│   │   └── zipRoutes.js       # API routes
│   ├── services/
│   │   └── zipService.js      # ZIP conversion logic
│   └── server.js              # Express server setup
├── public/
│   ├── index.html             # Frontend HTML
│   └── app.js                 # Frontend JavaScript
├── uploads/                   # Temporary upload directory
├── temp/                      # Temporary ZIP storage
├── .env.example               # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## SEO Optimization

The application includes comprehensive SEO features:

- **Meta Tags**: Title, description, keywords optimized for search engines
- **Open Graph Tags**: Social media sharing optimization
- **Twitter Cards**: Enhanced Twitter sharing
- **Structured Data**: Schema.org JSON-LD for rich snippets
- **Semantic HTML**: Proper HTML5 structure
- **Canonical URLs**: Prevent duplicate content issues
- **robots.txt**: Search engine crawler instructions
- **sitemap.xml**: Site structure for search engines
- **Fast Loading**: Optimized assets and compression

## Security Features

- **Helmet.js**: HTTP security headers
- **CORS**: Cross-origin resource sharing control
- **Rate Limiting**: Prevent abuse and DDoS
- **File Validation**: Strict file type and size validation
- **Automatic Cleanup**: Files deleted after 1 hour
- **Sanitized Inputs**: Prevention of directory traversal attacks

## Performance Optimization

- **Compression**: Gzip compression for responses
- **Efficient File Handling**: Stream-based file processing
- **Automatic Cleanup**: Background job removes old files
- **Optimized ZIP Creation**: Maximum compression level

## Future Enhancements

Based on your requirements for scaling:

1. **User Authentication** (Planned)
   - User accounts and login system
   - Usage tracking per user
   - Premium features for registered users

2. **Analytics Integration** (Planned)
   - Google Analytics for traffic monitoring
   - User behavior tracking
   - Conversion metrics

3. **Advertisement Integration** (Planned)
   - Google AdSense integration
   - Non-intrusive ad placement
   - Ad display based on user activity

4. **Premium Features** (Planned)
   - Larger file size limits
   - More files per conversion
   - Priority processing
   - No ads for premium users

5. **Additional Formats** (Planned)
   - Support for more file types
   - Image files (PNG, JPG, etc.)
   - Document files (DOCX, TXT, etc.)

## Deployment

### Production Checklist

1. Set `NODE_ENV=production` in `.env`
2. Update `APP_URL` with your domain
3. Configure proper file storage (consider cloud storage for scale)
4. Set up SSL certificate (HTTPS)
5. Configure reverse proxy (Nginx/Apache)
6. Set up monitoring and logging
7. Configure backup strategy
8. Update robots.txt and sitemap.xml with production URLs

### Recommended Hosting

- **VPS**: DigitalOcean, Linode, Vultr
- **PaaS**: Heroku, Railway, Render
- **Serverless**: AWS Lambda, Vercel (requires adaptation)

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000
APP_URL=https://yourdomain.com
MAX_FILE_SIZE=10485760
MAX_FILES=10
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Monitoring and Maintenance

- Check disk space regularly (uploads/temp directories)
- Monitor API response times
- Track error rates
- Review rate limit violations
- Update dependencies regularly

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues and questions, please open an issue on the repository.

## Acknowledgments

Built with modern web technologies and best practices for scalability, performance, and SEO optimization.
