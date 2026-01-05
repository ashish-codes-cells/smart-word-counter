// ===================================
// Constants & Configuration
// ===================================

const CONFIG = {
    CHARACTER_LIMIT: 10000,
    WARNING_THRESHOLD: 0.8, // 80%
    ERROR_THRESHOLD: 0.95,  // 95%
    READING_SPEED: 200,     // Words per minute
    AUTOSAVE_DELAY: 1000,   // Milliseconds
    TOAST_DURATION: 3000    // Milliseconds
};

const STORAGE_KEYS = {
    TEXT: 'wordCounter_text',
    THEME: 'wordCounter_theme'
};

// ===================================
// DOM Elements
// ===================================

const elements = {
    textInput: document.getElementById('textInput'),
    wordCount: document.getElementById('wordCount'),
    charCount: document.getElementById('charCount'),
    charCountNoSpace: document.getElementById('charCountNoSpace'),
    sentenceCount: document.getElementById('sentenceCount'),
    paragraphCount: document.getElementById('paragraphCount'),
    readingTime: document.getElementById('readingTime'),
    progressBar: document.getElementById('progressBar'),
    progressText: document.getElementById('progressText'),
    warnings: document.getElementById('warnings'),
    resetBtn: document.getElementById('resetBtn'),
    copyBtn: document.getElementById('copyBtn'),
    downloadTxtBtn: document.getElementById('downloadTxtBtn'),
    downloadPdfBtn: document.getElementById('downloadPdfBtn'),
    themeToggle: document.getElementById('themeToggle'),
    toast: document.getElementById('toast')
};

// ===================================
// State Management
// ===================================

let autosaveTimeout = null;

// ===================================
// Text Analysis Functions
// ===================================

/**
 * Counts words in text
 * @param {string} text - Input text
 * @returns {number} Word count
 */
function countWords(text) {
    if (!text.trim()) return 0;
    // Match sequences of non-whitespace characters
    const words = text.trim().match(/\S+/g);
    return words ? words.length : 0;
}

/**
 * Counts sentences in text
 * @param {string} text - Input text
 * @returns {number} Sentence count
 */
function countSentences(text) {
    if (!text.trim()) return 0;
    // Match sentence endings: . ! ? followed by space or end of string
    const sentences = text.match(/[.!?]+(?:\s|$)/g);
    return sentences ? sentences.length : 0;
}

/**
 * Counts paragraphs in text
 * @param {string} text - Input text
 * @returns {number} Paragraph count
 */
function countParagraphs(text) {
    if (!text.trim()) return 0;
    // Split by multiple newlines and filter empty strings
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    return paragraphs.length;
}

/**
 * Calculates reading time
 * @param {number} wordCount - Number of words
 * @returns {string} Reading time formatted string
 */
function calculateReadingTime(wordCount) {
    if (wordCount === 0) return '0 min';
    
    const minutes = Math.ceil(wordCount / CONFIG.READING_SPEED);
    
    if (minutes < 1) return '< 1 min';
    if (minutes === 1) return '1 min';
    return `${minutes} min`;
}

/**
 * Updates all statistics in the UI
 */
function updateStatistics() {
    const text = elements.textInput.value;
    
    // Get counts
    const words = countWords(text);
    const charsWithSpaces = text.length;
    const charsWithoutSpaces = text.replace(/\s/g, '').length;
    const sentences = countSentences(text);
    const paragraphs = countParagraphs(text);
    const readingTime = calculateReadingTime(words);
    
    // Update DOM
    elements.wordCount.textContent = words.toLocaleString();
    elements.charCount.textContent = charsWithSpaces.toLocaleString();
    elements.charCountNoSpace.textContent = charsWithoutSpaces.toLocaleString();
    elements.sentenceCount.textContent = sentences.toLocaleString();
    elements.paragraphCount.textContent = paragraphs.toLocaleString();
    elements.readingTime.textContent = readingTime;
    
    // Update progress bar
    updateProgressBar(charsWithSpaces);
    
    // Update warnings
    updateWarnings(charsWithSpaces, words);
    
    // Trigger autosave
    scheduleAutosave(text);
}

// ===================================
// Progress Bar & Warnings
// ===================================

/**
 * Updates the character limit progress bar
 * @param {number} charCount - Current character count
 */
function updateProgressBar(charCount) {
    const percentage = (charCount / CONFIG.CHARACTER_LIMIT) * 100;
    const cappedPercentage = Math.min(percentage, 100);
    
    elements.progressBar.style.width = `${cappedPercentage}%`;
    elements.progressText.textContent = `${charCount.toLocaleString()} / ${CONFIG.CHARACTER_LIMIT.toLocaleString()} characters`;
    
    // Change color based on threshold
    if (percentage >= CONFIG.ERROR_THRESHOLD * 100) {
        elements.progressBar.classList.add('warning');
    } else {
        elements.progressBar.classList.remove('warning');
    }
}

/**
 * Updates warning messages
 * @param {number} charCount - Current character count
 * @param {number} wordCount - Current word count
 */
function updateWarnings(charCount, wordCount) {
    const percentage = charCount / CONFIG.CHARACTER_LIMIT;
    let warningHTML = '';
    
    if (percentage >= CONFIG.ERROR_THRESHOLD) {
        warningHTML = `
            <div class="error-message">
                ⚠ <strong>Character limit almost reached!</strong> 
                You have ${(CONFIG.CHARACTER_LIMIT - charCount).toLocaleString()} characters remaining.
            </div>
        `;
    } else if (percentage >= CONFIG.WARNING_THRESHOLD) {
        warningHTML = `
            <div class="warning-message">
                ℹ <strong>Approaching character limit.</strong> 
                ${(CONFIG.CHARACTER_LIMIT - charCount).toLocaleString()} characters remaining.
            </div>
        `;
    }
    
    elements.warnings.innerHTML = warningHTML;
}

// ===================================
// Auto-save Functionality
// ===================================

/**
 * Schedules an autosave with debouncing
 * @param {string} text - Text to save
 */
function scheduleAutosave(text) {
    // Clear existing timeout
    if (autosaveTimeout) {
        clearTimeout(autosaveTimeout);
    }
    
    // Set new timeout
    autosaveTimeout = setTimeout(() => {
        saveToLocalStorage(text);
    }, CONFIG.AUTOSAVE_DELAY);
}

/**
 * Saves text to localStorage
 * @param {string} text - Text to save
 */
function saveToLocalStorage(text) {
    try {
        localStorage.setItem(STORAGE_KEYS.TEXT, text);
    } catch (error) {
        console.error('Failed to save to localStorage:', error);
    }
}

/**
 * Loads text from localStorage
 */
function loadFromLocalStorage() {
    try {
        const savedText = localStorage.getItem(STORAGE_KEYS.TEXT);
        if (savedText) {
            elements.textInput.value = savedText;
            updateStatistics();
        }
    } catch (error) {
        console.error('Failed to load from localStorage:', error);
    }
}

// ===================================
// Action Functions
// ===================================

/**
 * Resets/clears all text
 */
function resetText() {
    if (elements.textInput.value.trim() === '') {
        showToast('Text area is already empty', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to clear all text? This action cannot be undone.')) {
        elements.textInput.value = '';
        updateStatistics();
        localStorage.removeItem(STORAGE_KEYS.TEXT);
        showToast('Text cleared successfully', 'success');
    }
}

/**
 * Copies text to clipboard
 */
async function copyText() {
    const text = elements.textInput.value;
    
    if (!text.trim()) {
        showToast('No text to copy', 'error');
        return;
    }
    
    try {
        await navigator.clipboard.writeText(text);
        showToast('Text copied to clipboard!', 'success');
    } catch (error) {
        // Fallback method for older browsers
        fallbackCopyText(text);
    }
}

/**
 * Fallback copy method for older browsers
 * @param {string} text - Text to copy
 */
function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    
    try {
        document.execCommand('copy');
        showToast('Text copied to clipboard!', 'success');
    } catch (error) {
        showToast('Failed to copy text', 'error');
    }
    
    document.body.removeChild(textarea);
}

/**
 * Downloads text as a .txt file
 */
function downloadTxt() {
    const text = elements.textInput.value;
    
    if (!text.trim()) {
        showToast('No text to download', 'error');
        return;
    }
    
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `text-${getTimestamp()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showToast('Text file downloaded!', 'success');
}

/**
 * Downloads text as a PDF file
 * Using HTML canvas and data URL technique
 */
function downloadPdf() {
    const text = elements.textInput.value;
    
    if (!text.trim()) {
        showToast('No text to download', 'error');
        return;
    }
    
    // Create a hidden div for PDF content
    const container = document.createElement('div');
    container.style.cssText = `
        position: absolute;
        left: -9999px;
        width: 210mm;
        padding: 20mm;
        background: white;
        color: black;
        font-family: 'Times New Roman', serif;
        font-size: 12pt;
        line-height: 1.6;
    `;
    
    // Add title and content
    const title = document.createElement('h1');
    title.textContent = 'Text Document';
    title.style.cssText = 'font-size: 24pt; margin-bottom: 10mm;';
    
    const content = document.createElement('pre');
    content.textContent = text;
    content.style.cssText = 'white-space: pre-wrap; word-wrap: break-word; font-family: inherit;';
    
    const date = document.createElement('p');
    date.textContent = `Generated: ${new Date().toLocaleString()}`;
    date.style.cssText = 'color: #666; font-size: 10pt; margin-top: 10mm;';
    
    container.appendChild(title);
    container.appendChild(content);
    container.appendChild(date);
    document.body.appendChild(container);
    
    // Simple PDF download using window.print
    // Note: For production, consider using a library like jsPDF
    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Text Document</title>
            <style>
                body {
                    font-family: 'Times New Roman', serif;
                    font-size: 12pt;
                    line-height: 1.6;
                    padding: 20mm;
                    max-width: 210mm;
                    margin: 0 auto;
                }
                h1 {
                    font-size: 24pt;
                    margin-bottom: 10mm;
                }
                pre {
                    white-space: pre-wrap;
                    word-wrap: break-word;
                    font-family: inherit;
                }
                .date {
                    color: #666;
                    font-size: 10pt;
                    margin-top: 10mm;
                }
            </style>
        </head>
        <body>
            <h1>Text Document</h1>
            <pre>${escapeHtml(text)}</pre>
            <p class="date">Generated: ${new Date().toLocaleString()}</p>
        </body>
        </html>
    `);
    
    printWindow.document.close();
    
    setTimeout(() => {
        printWindow.print();
        printWindow.close();
        document.body.removeChild(container);
        showToast('PDF generation initiated!', 'success');
    }, 250);
}

/**
 * Escapes HTML special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Gets current timestamp for filenames
 * @returns {string} Formatted timestamp
 */
function getTimestamp() {
    const now = new Date();
    return now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
}

// ===================================
// Theme Management
// ===================================

/**
 * Toggles dark mode
 */
function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    const icon = elements.themeToggle.querySelector('.theme-icon');
    
    icon.textContent = isDark ? '☀' : '🌙';
    
    // Save preference
    try {
        localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch (error) {
        console.error('Failed to save theme preference:', error);
    }
}

/**
 * Loads theme preference
 */
function loadTheme() {
    try {
        const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const icon = elements.themeToggle.querySelector('.theme-icon');
        
        if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
            document.body.classList.add('dark-mode');
            icon.textContent = '☀';
        } else {
            icon.textContent = '🌙';
        }
    } catch (error) {
        console.error('Failed to load theme preference:', error);
    }
}

// ===================================
// Toast Notifications
// ===================================

/**
 * Shows a toast notification
 * @param {string} message - Message to display
 * @param {string} type - Type: 'success' or 'error'
 */
function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type}`;
    elements.toast.classList.add('show');
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, CONFIG.TOAST_DURATION);
}

// ===================================
// Event Listeners
// ===================================

/**
 * Initializes all event listeners
 */
function initEventListeners() {
    // Text input events
    elements.textInput.addEventListener('input', updateStatistics);
    elements.textInput.addEventListener('paste', () => {
        // Delay to let paste complete
        setTimeout(updateStatistics, 10);
    });
    
    // Action buttons
    elements.resetBtn.addEventListener('click', resetText);
    elements.copyBtn.addEventListener('click', copyText);
    elements.downloadTxtBtn.addEventListener('click', downloadTxt);
    elements.downloadPdfBtn.addEventListener('click', downloadPdf);
    
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K: Clear text
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            resetText();
        }
        
        // Ctrl/Cmd + Shift + C: Copy text
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
            e.preventDefault();
            copyText();
        }
        
        // Ctrl/Cmd + Shift + D: Download TXT
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
            e.preventDefault();
            downloadTxt();
        }
    });
}

// ===================================
// Initialization
// ===================================

/**
 * Initializes the application
 */
function init() {
    // Load saved data
    loadTheme();
    loadFromLocalStorage();
    
    // Initialize event listeners
    initEventListeners();
    
    // Initial statistics update
    updateStatistics();
    
    // Focus on text input
    elements.textInput.focus();
    
    console.log('Smart Word Counter initialized successfully!');
}

// ===================================
// Start Application
// ===================================

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ===================================
// Export for testing (optional)
// ===================================

// Uncomment if you need to test functions
// window.WordCounter = {
//     countWords,
//     countSentences,
//     countParagraphs,
//     calculateReadingTime
// };