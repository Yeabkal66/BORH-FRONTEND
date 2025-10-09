const { useState, useEffect, useRef } = React;
const { motion, AnimatePresence } = framerMotion;

const API_URL = 'YOUR_RENDER_BACKEND_URL'; // Change this to your backend URL

const EventApp = () => {
    const [eventData, setEventData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState(null);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadMessage, setUploadMessage] = useState('');
    const fileInputRef = useRef(null);
    const [allImages, setAllImages] = useState([]);

    const eventId = window.location.pathname.split('/').pop();

    useEffect(() => {
        fetchEventData();
        createParticles();
        setupScrollAnimations();
    }, []);

    const createParticles = () => {
        const particlesContainer = document.createElement('div');
        particlesContainer.className = 'particles';
        document.body.appendChild(particlesContainer);

        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.width = `${Math.random() * 4 + 2}px`;
            particle.style.height = particle.style.width;
            particle.style.left = `${Math.random() * 100}vw`;
            particle.style.animationDelay = `${Math.random() * 20}s`;
            particle.style.animationDuration = `${Math.random() * 10 + 15}s`;
            particlesContainer.appendChild(particle);
        }
    };

    const setupScrollAnimations = () => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.fade-in').forEach(el => {
            observer.observe(el);
        });
    };

    const fetchEventData = async () => {
        try {
            const response = await axios.get(`${API_URL}/api/events/${eventId}`);
            setEventData(response.data);
            
            const combined = [
                ...response.data.preloadedPhotos.map((img, i) => ({ ...img, index: i, type: 'preloaded' })),
                ...response.data.guestPhotos.map((img, i) => ({ ...img, index: i + response.data.preloadedPhotos.length, type: 'guest' }))
            ];
            setAllImages(combined);
        } catch (error) {
            console.error('Error fetching event:', error);
            setEventData(null);
        } finally {
            setLoading(false);
        }
    };

    const handleImageClick = (image, index) => {
        setSelectedImage(image);
        setCurrentImageIndex(allImages.findIndex(img => img.url === image.url));
    };

    const navigateImage = (direction) => {
        let newIndex = currentImageIndex + direction;
        if (newIndex < 0) newIndex = allImages.length - 1;
        if (newIndex >= allImages.length) newIndex = 0;
        setCurrentImageIndex(newIndex);
        setSelectedImage(allImages[newIndex]);
    };

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            uploadPhoto(file);
        }
    };

    const handleDrop = (event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) {
            uploadPhoto(file);
        }
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        event.currentTarget.classList.add('dragover');
    };

    const handleDragLeave = (event) => {
        event.currentTarget.classList.remove('dragover');
    };

    const uploadPhoto = async (file) => {
        if (!eventData.uploadEnabled) return;

        setUploading(true);
        setUploadProgress(0);
        setUploadMessage('');

        const formData = new FormData();
        formData.append('photo', file);

        try {
            const response = await axios.post(`${API_URL}/api/upload/${eventId}`, formData, {
                onUploadProgress: (progressEvent) => {
                    const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percent);
                },
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            setUploadMessage('🎉 Photo uploaded successfully!');
            setTimeout(() => {
                setUploadMessage('');
                fetchEventData(); // Refresh data
            }, 3000);
        } catch (error) {
            setUploadMessage(`❌ Upload failed: ${error.response?.data?.error || 'Unknown error'}`);
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };

    if (loading) {
        return React.createElement('div', { className: 'loading' },
            React.createElement('div', { className: 'spinner' }),
            'Loading event...'
        );
    }

    if (!eventData) {
        return React.createElement('div', { className: 'loading' }, 'Event not found');
    }

    return React.createElement('div', { className: 'event-app' },
        // Header Section
        React.createElement('div', {
            className: 'header',
            style: { backgroundImage: `url(${eventData.event.backgroundImage?.url})` }
        },
            React.createElement('div', { className: 'header-content' },
                React.createElement('h1', { className: 'welcome-text' }, eventData.event.welcomeText),
                React.createElement('p', { className: 'description' }, eventData.event.description),
                
                // Action Buttons
                React.createElement('div', { className: 'button-container' },
                    eventData.uploadEnabled && React.createElement('button', {
                        className: 'action-btn',
                        onClick: () => fileInputRef.current?.click()
                    },
                        React.createElement('i', { className: 'fas fa-cloud-upload-alt' }),
                        'Upload Photos'
                    ),
                    
                    (eventData.preloadedPhotos.length > 0 || eventData.guestPhotos.length > 0) &&
                    React.createElement('button', {
                        className: 'action-btn',
                        onClick: () => {
                            document.getElementById('gallery').scrollIntoView({ 
                                behavior: 'smooth',
                                block: 'start'
                            });
                        }
                    },
                        React.createElement('i', { className: 'fas fa-images' }),
                        'View Album'
                    )
                )
            )
        ),

        // Upload Section
        eventData.uploadEnabled && React.createElement('div', { className: 'upload-section fade-in' },
            React.createElement('div', {
                className: `upload-area ${uploading ? 'dragover' : ''}`,
                onDrop: handleDrop,
                onDragOver: handleDragOver,
                onDragLeave: handleDragLeave,
                onClick: () => fileInputRef.current?.click()
            },
                React.createElement('div', { className: 'upload-icon' },
                    React.createElement('i', { className: 'fas fa-cloud-upload-alt' })
                ),
                React.createElement('h3', null, 'Upload Your Photos'),
                React.createElement('p', { style: { opacity: 0.7, marginTop: '10px' } }, 
                    `Limit: ${eventData.event.uploadLimit} photos • Click or drag & drop`
                )
            ),

            uploading && React.createElement('div', { className: 'progress-container' },
                React.createElement('div', { className: 'progress-bar' },
                    React.createElement('div', { 
                        className: 'progress-fill',
                        style: { width: `${uploadProgress}%` }
                    })
                ),
                React.createElement('p', { style: { textAlign: 'center', opacity: 0.8 } }, 
                    `Uploading... ${uploadProgress}%`
                )
            ),

            uploadMessage && React.createElement('div', { 
                className: uploadMessage.includes('🎉') ? 'success-message' : 'error-message'
            }, uploadMessage)
        ),

        // Gallery Section
        React.createElement('div', { id: 'gallery', className: 'gallery-section' },
            // Preloaded Photos
            eventData.preloadedPhotos.length > 0 && [
                React.createElement('h2', { 
                    className: 'section-title fade-in', 
                    key: 'preloaded-title' 
                }, 'Event Photos'),
                React.createElement('div', { 
                    className: 'grid-gallery fade-in', 
                    key: 'preloaded-gallery' 
                },
                    eventData.preloadedPhotos.map((photo, index) =>
                        React.createElement('div', {
                            key: photo.public_id,
                            className: 'grid-item',
                            onClick: () => handleImageClick(photo, index)
                        },
                            React.createElement('img', {
                                src: photo.url,
                                alt: `Event photo ${index + 1}`,
                                className: 'grid-img',
                                loading: 'lazy'
                            })
                        )
                    )
                )
            ],

            // Guest Photos Separator
            eventData.guestPhotos.length > 0 && eventData.preloadedPhotos.length > 0 &&
            React.createElement('div', { 
                className: 'separator fade-in', 
                key: 'separator' 
            }),

            // Guest Photos
            eventData.guestPhotos.length > 0 && [
                eventData.preloadedPhotos.length > 0 && 
                React.createElement('h2', { 
                    className: 'section-title fade-in', 
                    key: 'guest-title' 
                }, 'Photos from Guests'),
                
                React.createElement('div', { 
                    className: 'grid-gallery fade-in', 
                    key: 'guest-gallery' 
                },
                    eventData.guestPhotos.map((photo, index) =>
                        React.createElement('div', {
                            key: photo.public_id,
                            className: 'grid-item',
                            onClick: () => handleImageClick(photo, index + eventData.preloadedPhotos.length)
                        },
                            React.createElement('img', {
                                src: photo.url,
                                alt: `Guest photo ${index + 1}`,
                                className: 'grid-img',
                                loading: 'lazy'
                            })
                        )
                    )
                )
            ],

            // Empty State
            eventData.preloadedPhotos.length === 0 && eventData.guestPhotos.length === 0 &&
            React.createElement('div', { className: 'empty-state fade-in' },
                React.createElement('div', { className: 'empty-icon' },
                    React.createElement('i', { className: 'fas fa-camera' })
                ),
                React.createElement('h3', null, 'No photos yet'),
                React.createElement('p', null, 'Be the first to upload a photo!')
            )
        ),

        // Hidden File Input
        React.createElement('input', {
            ref: fileInputRef,
            type: 'file',
            accept: 'image/*',
            style: { display: 'none' },
            onChange: handleFileSelect
        }),

        // Image Modal
        selectedImage && React.createElement(AnimatePresence, { key: 'modal' },
            React.createElement('div', { 
                className: 'modal-overlay', 
                onClick: () => setSelectedImage(null) 
            },
                React.createElement(motion.div, { 
                    className: 'modal-content', 
                    onClick: (e) => e.stopPropagation(),
                    initial: { scale: 0.8, opacity: 0 },
                    animate: { scale: 1, opacity: 1 },
                    exit: { scale: 0.8, opacity: 0 }
                },
                    React.createElement('button', {
                        className: 'modal-close',
                        onClick: () => setSelectedImage(null)
                    }, '×'),

                    React.createElement('button', {
                        className: 'modal-nav modal-prev',
                        onClick: () => navigateImage(-1)
                    }, '‹'),

                    React.createElement('img', {
                        src: selectedImage.url,
                        className: 'modal-img',
                        alt: 'Enlarged view'
                    }),

                    React.createElement('button', {
                        className: 'modal-nav modal-next',
                        onClick: () => navigateImage(1)
                    }, '›'),

                    React.createElement('div', { className: 'modal-counter' },
                        `${currentImageIndex + 1} / ${allImages.length}`
                    )
                )
            )
        )
    );
};

ReactDOM.render(React.createElement(EventApp), document.getElementById('root'));
