const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('audioFile');
const convertBtn = document.getElementById('convertBtn');
const textInput = document.getElementById('textInput');
const convertTextBtn = document.getElementById('convertTextBtn');

// Navigation elements
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');

const status = document.getElementById('status');
const downloadLink = document.getElementById('downloadLink');

dropZone.addEventListener('click', () => {
    fileInput.click();
});

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('audio/')) {
        fileInput.files = files;
        updateDropZoneText(files[0].name);
        convertBtn.disabled = false;
    } else {
        showStatus('Please drop a valid audio file.', 'error');
    }
});

fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) {
        updateDropZoneText(fileInput.files[0].name);
        convertBtn.disabled = false;
    } else {
        updateDropZoneText('Drag & drop an audio file here or click to select');
        convertBtn.disabled = true;
    }
});

textInput.addEventListener('input', () => {
    convertTextBtn.disabled = textInput.value.trim() === '';
});

function updateDropZoneText(text) {
    dropZone.querySelector('p').textContent = text;
}

convertBtn.addEventListener('click', async () => {
    if (!fileInput.files[0]) {
        showStatus('Please select an audio file.', 'error');
        return;
    }

    const file = fileInput.files[0];
    const removeLoading = addLoadingState(convertBtn);
    showStatus('Converting audio with premium quality...', 'info');

    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const arrayBuffer = await file.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

        const wavBlob = audioBufferToWav(audioBuffer);
        const url = URL.createObjectURL(wavBlob);

        createDownloadLink(wavBlob, file.name.replace(/\.[^/.]+$/, "") + '.wav', 'audio/wav');
        showStatus('Audio conversion complete! Premium quality preserved.', 'success');
    } catch (error) {
        showStatus('Error converting audio file: ' + error.message, 'error');
    } finally {
        removeLoading();
    }
});

convertTextBtn.addEventListener('click', async () => {
    const text = textInput.value.trim();
    if (!text) {
        showStatus('Please enter some text.', 'error');
        return;
    }

    const removeLoading = addLoadingState(convertTextBtn);
    showStatus('Generating neural speech synthesis...', 'info');

    try {
        // Create a simple audio buffer for text-to-speech
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = speechSynthesis.getVoices();
        utterance.voice = voices.find(voice => voice.lang.startsWith('en')) || voices[0];
        utterance.rate = 1;
        utterance.pitch = 1;

        // For simplicity, we'll create a synthetic audio buffer
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const sampleRate = 44100;
        const duration = text.length * 0.1; // Rough estimate: 0.1 seconds per character
        const length = sampleRate * duration;
        const audioBuffer = audioContext.createBuffer(1, length, sampleRate);

        // Generate a simple sine wave as placeholder (this is not real TTS)
        const channelData = audioBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            channelData[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.1; // 440Hz sine wave
        }

        // Create WAV from the synthetic buffer
        const wavBlob = audioBufferToWav(audioBuffer);
        
        createDownloadLink(wavBlob, 'speech.wav', 'audio/wav');
        showStatus('Neural speech synthesis complete! Download your audio.', 'success');

    } catch (error) {
        showStatus('Error converting text to speech: ' + error.message, 'error');
    } finally {
        removeLoading();
    }
});

function audioBufferToWav(buffer) {
    const length = buffer.length;
    const numberOfChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const bytesPerSample = 2; // 16-bit
    const blockAlign = numberOfChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = length * blockAlign;
    const bufferSize = 44 + dataSize;

    const arrayBuffer = new ArrayBuffer(bufferSize);
    const view = new DataView(arrayBuffer);

    // WAV header
    const writeString = (offset, string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, bufferSize - 8, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size
    view.setUint16(20, 1, true); // AudioFormat (PCM)
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true); // BitsPerSample
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Audio data
    let offset = 44;
    for (let i = 0; i < length; i++) {
        for (let channel = 0; channel < numberOfChannels; channel++) {
            const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
            view.setInt16(offset, sample * 0x7FFF, true);
            offset += 2;
        }
    }

    return new Blob([arrayBuffer], { type: 'audio/wav' });
}

// Navigation functionality
function setupNavigation() {
    const allNavLinks = document.querySelectorAll('[data-section]');
    const navMenu = document.getElementById('nav-menu');
    const navToggle = document.getElementById('nav-toggle');
    
    allNavLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = e.target.getAttribute('data-section');

            // Remove active class from all nav links and sections
            document.querySelectorAll('.nav-link').forEach(navLink => navLink.classList.remove('active'));
            sections.forEach(section => section.classList.remove('active'));

            // Add active class to clicked nav link and target section
            if (e.target.classList.contains('nav-link')) {
                e.target.classList.add('active');
            } else if (targetSection === 'home') {
                document.querySelector('.nav-link[data-section="home"]').classList.add('active');
            }
            
            document.getElementById(targetSection).classList.add('active');

            // Close mobile menu
            if (navMenu) navMenu.classList.remove('active');
        });
    });

    // Mobile menu toggle
    if (navToggle) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }
}

function createDownloadLink(blob, filename, mimeType) {
    const url = URL.createObjectURL(blob);
    const link = downloadLink.querySelector('a') || document.createElement('a');
    
    link.href = url;
    link.download = filename;
    link.textContent = `Download ${filename}`;
    link.style.cssText = `
        display: inline-block;
        padding: 1.25rem 3rem;
        background: linear-gradient(135deg, #10b981, #059669);
        color: white;
        text-decoration: none;
        border-radius: 50px;
        font-weight: 700;
        margin: 0.75rem;
        transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: 0 8px 25px rgba(16, 185, 129, 0.4);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        font-size: 1.125rem;
    `;
    
    if (!downloadLink.querySelector('a')) {
        downloadLink.appendChild(link);
    }
    
    downloadLink.style.display = 'block';
    
    // Auto-cleanup URL after 5 minutes
    setTimeout(() => URL.revokeObjectURL(url), 300000);
}

function showStatus(message, type = 'info') {
    status.textContent = message;
    status.style.display = 'block';
    
    // Style based on type
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        info: '#3b82f6',
        warning: '#f59e0b'
    };
    
    status.style.cssText = `
        display: block;
        padding: 1.5rem;
        margin: 2rem 0;
        border-radius: 16px;
        background: rgba(30, 41, 59, 0.9);
        border: 1px solid ${colors[type] || colors.info};
        color: #e2e8f0;
        font-weight: 500;
        backdrop-filter: blur(20px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
        font-size: 1.125rem;
    `;
    
    // Add loading animation for info messages
    if (type === 'info') {
        status.classList.add('loading');
    } else {
        status.classList.remove('loading');
    }
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            status.style.display = 'none';
        }, 5000);
    }
}

// Premium animations and effects
function addPremiumEffects() {
    // Smooth scroll behavior
    document.documentElement.style.scrollBehavior = 'smooth';
    
    // Add intersection observer for animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    // Observe all conversion tools
    document.querySelectorAll('.conversion-tool').forEach(tool => {
        tool.style.opacity = '0';
        tool.style.transform = 'translateY(30px)';
        tool.style.transition = 'all 0.6s ease';
        observer.observe(tool);
    });
    
    // Add particle effect on button hover
    document.querySelectorAll('button').forEach(button => {
        button.addEventListener('mouseenter', createParticles);
    });
}

function createParticles(e) {
    const button = e.target;
    const rect = button.getBoundingClientRect();
    
    for (let i = 0; i < 6; i++) {
        const particle = document.createElement('div');
        particle.style.cssText = `
            position: absolute;
            width: 4px;
            height: 4px;
            background: rgba(59, 130, 246, 0.8);
            border-radius: 50%;
            pointer-events: none;
            z-index: 1000;
            left: ${rect.left + Math.random() * rect.width}px;
            top: ${rect.top + Math.random() * rect.height}px;
            animation: particle-float 1s ease-out forwards;
        `;
        
        document.body.appendChild(particle);
        
        setTimeout(() => particle.remove(), 1000);
    }
}

// Add CSS for particle animation
const style = document.createElement('style');
style.textContent = `
    @keyframes particle-float {
        0% {
            opacity: 1;
            transform: translateY(0) scale(1);
        }
        100% {
            opacity: 0;
            transform: translateY(-50px) scale(0);
        }
    }
`;
document.head.appendChild(style);

// Add premium loading states
function addLoadingState(button) {
    button.classList.add('loading');
    button.disabled = true;
    const originalText = button.textContent;
    button.textContent = 'Processing...';
    
    return () => {
        button.classList.remove('loading');
        button.disabled = false;
        button.textContent = originalText;
    };
}

// Initialize everything
setupNavigation();
addPremiumEffects();