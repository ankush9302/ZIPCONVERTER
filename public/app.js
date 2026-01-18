// File upload and conversion management
class ZipConverterApp {
  constructor() {
    this.files = [];
    this.initElements();
    this.attachEventListeners();
  }

  initElements() {
    this.uploadArea = document.getElementById('uploadArea');
    this.fileInput = document.getElementById('fileInput');
    this.fileList = document.getElementById('fileList');
    this.convertBtn = document.getElementById('convertBtn');
    this.clearBtn = document.getElementById('clearBtn');
    this.zipNameInput = document.getElementById('zipName');
    this.alertContainer = document.getElementById('alertContainer');
    this.loading = document.getElementById('loading');
  }

  attachEventListeners() {
    // Upload area click
    this.uploadArea.addEventListener('click', () => this.fileInput.click());

    // File input change
    this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

    // Drag and drop
    this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
    this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
    this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));

    // Convert button
    this.convertBtn.addEventListener('click', () => this.convertToZip());

    // Clear button
    this.clearBtn.addEventListener('click', () => this.clearFiles());
  }

  handleDragOver(e) {
    e.preventDefault();
    this.uploadArea.classList.add('dragover');
  }

  handleDragLeave(e) {
    e.preventDefault();
    this.uploadArea.classList.remove('dragover');
  }

  handleDrop(e) {
    e.preventDefault();
    this.uploadArea.classList.remove('dragover');

    const files = Array.from(e.dataTransfer.files);
    this.addFiles(files);
  }

  handleFileSelect(e) {
    const files = Array.from(e.target.files);
    this.addFiles(files);
    e.target.value = ''; // Reset input
  }

  addFiles(newFiles) {
    const validFiles = newFiles.filter(file => this.validateFile(file));

    if (validFiles.length === 0) {
      return;
    }

    // Check total file count
    if (this.files.length + validFiles.length > 10) {
      this.showAlert('You can upload a maximum of 10 files', 'error');
      return;
    }

    // Add files to the list
    validFiles.forEach(file => {
      if (!this.files.find(f => f.name === file.name && f.size === file.size)) {
        this.files.push(file);
      }
    });

    this.renderFileList();
    this.updateButtons();
    this.showAlert(`${validFiles.length} file(s) added successfully`, 'success');
  }

  validateFile(file) {
    const validTypes = ['application/pdf', 'text/csv', 'application/vnd.ms-excel'];
    const validExtensions = ['.pdf', '.csv'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    const extension = '.' + file.name.split('.').pop().toLowerCase();

    if (!validTypes.includes(file.type) && !validExtensions.includes(extension)) {
      this.showAlert(`Invalid file type: ${file.name}. Only PDF and CSV files are allowed.`, 'error');
      return false;
    }

    if (file.size > maxSize) {
      this.showAlert(`File too large: ${file.name}. Maximum size is 10MB.`, 'error');
      return false;
    }

    return true;
  }

  renderFileList() {
    if (this.files.length === 0) {
      this.fileList.innerHTML = '';
      return;
    }

    this.fileList.innerHTML = this.files.map((file, index) => `
      <div class="file-item">
        <div class="file-info">
          <div class="file-icon">${this.getFileIcon(file.name)}</div>
          <div class="file-details">
            <div class="file-name">${this.escapeHtml(file.name)}</div>
            <div class="file-size">${this.formatFileSize(file.size)}</div>
          </div>
        </div>
        <button class="remove-btn" onclick="app.removeFile(${index})" title="Remove file">
          ✕
        </button>
      </div>
    `).join('');
  }

  removeFile(index) {
    this.files.splice(index, 1);
    this.renderFileList();
    this.updateButtons();
    this.showAlert('File removed', 'success');
  }

  clearFiles() {
    this.files = [];
    this.renderFileList();
    this.updateButtons();
    this.zipNameInput.value = '';
    this.showAlert('All files cleared', 'success');
  }

  updateButtons() {
    const hasFiles = this.files.length > 0;
    this.convertBtn.disabled = !hasFiles;
    this.clearBtn.disabled = !hasFiles;
  }

  async convertToZip() {
    if (this.files.length === 0) {
      this.showAlert('Please select files to convert', 'error');
      return;
    }

    this.loading.classList.add('active');
    this.convertBtn.disabled = true;
    this.clearBtn.disabled = true;

    try {
      const formData = new FormData();

      this.files.forEach(file => {
        formData.append('files', file);
      });

      const zipName = this.zipNameInput.value.trim();
      if (zipName) {
        formData.append('zipName', zipName);
      }

      const response = await fetch('/api/convert', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Conversion failed');
      }

      this.showAlert('ZIP file created successfully! Downloading...', 'success');

      // Download the file
      await this.downloadFile(data.downloadUrl, data.fileName);

      // Clear files after successful conversion
      setTimeout(() => {
        this.clearFiles();
      }, 1000);

    } catch (error) {
      console.error('Conversion error:', error);
      this.showAlert(error.message || 'Failed to convert files. Please try again.', 'error');
    } finally {
      this.loading.classList.remove('active');
      this.updateButtons();
    }
  }

  async downloadFile(url, fileName) {
    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error('Download error:', error);
      this.showAlert('Failed to download file. Please try again.', 'error');
    }
  }

  showAlert(message, type = 'success') {
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    const icon = type === 'success' ? '✓' : '✕';

    const alert = document.createElement('div');
    alert.className = `alert ${alertClass}`;
    alert.innerHTML = `<span>${icon}</span><span>${this.escapeHtml(message)}</span>`;

    this.alertContainer.innerHTML = '';
    this.alertContainer.appendChild(alert);

    // Auto remove after 5 seconds
    setTimeout(() => {
      alert.style.transition = 'opacity 0.3s';
      alert.style.opacity = '0';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  }

  getFileIcon(fileName) {
    const extension = fileName.split('.').pop().toLowerCase();
    switch (extension) {
      case 'pdf':
        return '📄';
      case 'csv':
        return '📊';
      default:
        return '📁';
    }
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Feedback Modal Handler
class FeedbackHandler {
  constructor() {
    this.initElements();
    this.attachEventListeners();
  }

  initElements() {
    this.feedbackBtn = document.getElementById('feedbackBtn');
    this.feedbackModal = document.getElementById('feedbackModal');
    this.closeModal = document.getElementById('closeModal');
    this.feedbackForm = document.getElementById('feedbackForm');
  }

  attachEventListeners() {
    // Open modal
    this.feedbackBtn.addEventListener('click', () => this.openModal());

    // Close modal
    this.closeModal.addEventListener('click', () => this.closeModalHandler());

    // Close on outside click
    this.feedbackModal.addEventListener('click', (e) => {
      if (e.target === this.feedbackModal) {
        this.closeModalHandler();
      }
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.feedbackModal.classList.contains('active')) {
        this.closeModalHandler();
      }
    });

    // Handle form submission
    this.feedbackForm.addEventListener('submit', (e) => this.handleSubmit(e));
  }

  openModal() {
    this.feedbackModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  closeModalHandler() {
    this.feedbackModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  async handleSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('feedbackName').value.trim();
    const email = document.getElementById('feedbackEmail').value.trim();
    const type = document.getElementById('feedbackType').value;
    const message = document.getElementById('feedbackMessage').value.trim();

    // Validation
    if (!name || !email || !type || !message) {
      app.showAlert('Please fill in all required fields', 'error');
      return;
    }

    if (message.length < 10) {
      app.showAlert('Message must be at least 10 characters', 'error');
      return;
    }

    // Disable submit button
    const submitBtn = this.feedbackForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Sending...</span>';

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, type, message })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send feedback');
      }

      app.showAlert(data.message || 'Thank you for your feedback!', 'success');
      this.feedbackForm.reset();
      this.closeModalHandler();
    } catch (error) {
      console.error('Feedback error:', error);
      app.showAlert(error.message || 'Failed to send feedback. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>Send Feedback</span>';
    }
  }
}

// Initialize app when DOM is ready
let app;
let feedbackHandler;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    app = new ZipConverterApp();
    feedbackHandler = new FeedbackHandler();
  });
} else {
  app = new ZipConverterApp();
  feedbackHandler = new FeedbackHandler();
}
