/* ==========================================================================
   Basavaraju R Portfolio - Custom Javascript Logic
   3D Particle Projection Engine, Typewriter, Intersection Observers, Form
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. Interactive 3D Canvas Particle Engine ---
    const canvas = document.getElementById('particleCanvas');
    const ctx = canvas.getContext('2d');
    
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    let centerX = width / 2;
    let centerY = height / 2;
    
    const particles = [];
    const maxParticles = 120;
    const connectionDistance = 110;
    
    // Mouse Interaction States
    const mouse = {
        x: null,
        y: null,
        targetX: 0,
        targetY: 0,
        currentX: 0,
        currentY: 0,
        active: false
    };
    
    // Track Mouse Coordinates
    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.targetX = (e.clientX - centerX) * 0.0015;
        mouse.targetY = (e.clientY - centerY) * 0.0015;
        mouse.active = true;
    });
    
    window.addEventListener('mouseleave', () => {
        mouse.x = null;
        mouse.y = null;
        mouse.targetX = 0;
        mouse.targetY = 0;
        mouse.active = false;
    });
    
    // Resize Event
    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        centerX = width / 2;
        centerY = height / 2;
    });
    
    // 3D Particle Class
    class Particle3D {
        constructor() {
            this.reset();
            // Stagger initial placements to prevent clump at center
            this.z = Math.random() * 800 - 400; 
        }
        
        reset() {
            this.x = Math.random() * 800 - 400;
            this.y = Math.random() * 800 - 400;
            this.z = 400; // Start far in background
            this.size = Math.random() * 1.5 + 1;
            
            // Random base speeds
            this.speedX = Math.random() * 0.4 - 0.2;
            this.speedY = Math.random() * 0.4 - 0.2;
            this.speedZ = Math.random() * -0.5 - 0.3; // Moves forward towards camera
        }
        
        update(rotX, rotY) {
            // Constant forward translation
            this.z += this.speedZ;
            this.x += this.speedX;
            this.y += this.speedY;
            
            // Loop particles back to back-plane if they pass the camera
            if (this.z < -400) {
                this.reset();
            }
            
            // 3D Rotations
            let x1 = this.x;
            let y1 = this.y;
            let z1 = this.z;
            
            // Rotate Y-axis (yaw)
            let cosY = Math.cos(rotY);
            let sinY = Math.sin(rotY);
            let rx = x1 * cosY - z1 * sinY;
            let rz = x1 * sinY + z1 * cosY;
            
            // Rotate X-axis (pitch)
            let cosX = Math.cos(rotX);
            let sinX = Math.sin(rotX);
            let ry = y1 * cosX - rz * sinX;
            let finalZ = y1 * sinX + rz * cosX;
            
            this.rotatedX = rx;
            this.rotatedY = ry;
            this.rotatedZ = finalZ;
            
            // Perspective Projection
            const focalLength = 400;
            const distance = 500; // Camera distance offset
            
            // Prevent division by zero or negative perspective scaling
            const denom = finalZ + distance;
            if (denom <= 0) return;
            
            this.screenX = centerX + rx * (focalLength / denom);
            this.screenY = centerY + ry * (focalLength / denom);
            this.screenSize = this.size * (focalLength / denom);
        }
        
        draw() {
            if (!this.screenX || !this.screenY || this.screenSize < 0.1) return;
            
            // Calculate opacity based on depth (fog effect)
            let alpha = (this.rotatedZ + 400) / 800; // 0 to 1
            alpha = Math.max(0.1, Math.min(alpha, 0.8));
            
            ctx.beginPath();
            ctx.arc(this.screenX, this.screenY, this.screenSize, 0, Math.PI * 2);
            
            // Depth-based color shifting (purple in back, cyan in front)
            if (this.rotatedZ > 100) {
                ctx.fillStyle = `rgba(0, 240, 255, ${alpha})`; // Cyan front
            } else {
                ctx.fillStyle = `rgba(217, 70, 239, ${alpha})`; // Purple back
            }
            ctx.fill();
        }
    }
    
    // Initialize Particles
    for (let i = 0; i < maxParticles; i++) {
        particles.push(new Particle3D());
    }
    
    // Animation Loop
    function animate() {
        ctx.clearRect(0, 0, width, height);
        
        // Smoothly interpolate rotation angles based on mouse
        mouse.currentX += (mouse.targetX - mouse.currentX) * 0.05;
        mouse.currentY += (mouse.targetY - mouse.currentY) * 0.05;
        
        // Base auto-orbit + mouse distortion
        const time = Date.now() * 0.0001;
        const finalRotX = mouse.currentY + Math.sin(time) * 0.1;
        const finalRotY = mouse.currentX + time;
        
        // Update & project all particles
        particles.forEach(p => p.update(finalRotX, finalRotY));
        
        // Draw connections (constellation lines) in projected 2D space
        ctx.lineWidth = 0.5;
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const p1 = particles[i];
                const p2 = particles[j];
                
                if (p1.screenX && p1.screenY && p2.screenX && p2.screenY) {
                    const dx = p1.screenX - p2.screenX;
                    const dy = p1.screenY - p2.screenY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    if (dist < connectionDistance) {
                        // Calculate line opacity based on distance and average depth
                        let opacity = (1 - dist / connectionDistance) * 0.15;
                        
                        // Apply additional fading based on depth
                        const avgDepth = (p1.rotatedZ + p2.rotatedZ) / 2;
                        let depthFade = (avgDepth + 400) / 800;
                        opacity *= Math.max(0.1, Math.min(depthFade, 1));
                        
                        ctx.beginPath();
                        ctx.moveTo(p1.screenX, p1.screenY);
                        ctx.lineTo(p2.screenX, p2.screenY);
                        
                        // Gradient connection
                        const grad = ctx.createLinearGradient(p1.screenX, p1.screenY, p2.screenX, p2.screenY);
                        grad.addColorStop(0, `rgba(0, 240, 255, ${opacity})`);
                        grad.addColorStop(1, `rgba(217, 70, 239, ${opacity})`);
                        
                        ctx.strokeStyle = grad;
                        ctx.stroke();
                    }
                }
            }
        }
        
        // Draw individual particles
        particles.forEach(p => p.draw());
        
        requestAnimationFrame(animate);
    }
    
    // Start Canvas
    animate();
    
    
    // --- 2. Typewriter Typographic Effect ---
    const typewriterElement = document.getElementById('typewriter');
    const roles = [
        "Aspiring Software Engineer", 
        "Full-Stack Developer", 
        "AI & Data Analytics Enthusiast"
    ];
    
    let currentRoleIdx = 0;
    let currentCharIdx = 0;
    let isDeleting = false;
    let typeDelay = 80;
    
    function handleTypewriter() {
        const currentRole = roles[currentRoleIdx];
        
        if (isDeleting) {
            typewriterElement.textContent = currentRole.substring(0, currentCharIdx - 1);
            currentCharIdx--;
            typeDelay = 40; // Erases faster
        } else {
            typewriterElement.textContent = currentRole.substring(0, currentCharIdx + 1);
            currentCharIdx++;
            typeDelay = 80; // Standard typing speed
        }
        
        if (!isDeleting && currentCharIdx === currentRole.length) {
            // Fully typed, pause
            typeDelay = 2000;
            isDeleting = true;
        } else if (isDeleting && currentCharIdx === 0) {
            // Fully deleted, move to next role
            isDeleting = false;
            currentRoleIdx = (currentRoleIdx + 1) % roles.length;
            typeDelay = 400; // Small delay before typing next word
        }
        
        setTimeout(handleTypewriter, typeDelay);
    }
    
    // Initiate typewriter
    setTimeout(handleTypewriter, 1000);
    
    
    // --- 3. Hamburger Navigation Menu ---
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const navMenu = document.getElementById('navMenu');
    
    hamburgerBtn.addEventListener('click', () => {
        hamburgerBtn.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
    
    // Global helper function to close nav on link click
    window.closeMenu = () => {
        hamburgerBtn.classList.remove('active');
        navMenu.classList.remove('active');
    };
    
    
    // --- 4. Intersection Observers ---
    
    // (A) Scroll Active Menu Highlight
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-link');
    
    const navObserverOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.35 // Triggers when 35% of the section is visible
    };
    
    const navObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const currentId = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${currentId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, navObserverOptions);
    
    sections.forEach(section => navObserver.observe(section));
    
    
    // (B) Statistics Counter Animations
    const statsSection = document.querySelector('.about-section');
    const statsNums = document.querySelectorAll('.stats-num');
    let countersStarted = false;
    
    const statsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !countersStarted) {
                countersStarted = true;
                statsNums.forEach(num => {
                    const target = parseInt(num.getAttribute('data-val'));
                    const duration = 1500; // 1.5 seconds animation
                    const startTime = performance.now();
                    
                    function updateCounter(currentTime) {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        
                        // Ease Out Quad
                        const easedProgress = progress * (2 - progress);
                        const currentVal = Math.floor(easedProgress * target);
                        
                        num.textContent = currentVal;
                        
                        if (progress < 1) {
                            requestAnimationFrame(updateCounter);
                        } else {
                            num.textContent = target; // Ensure exact final value
                        }
                    }
                    
                    requestAnimationFrame(updateCounter);
                });
            }
        });
    }, { threshold: 0.1 });
    
    if (statsSection) statsObserver.observe(statsSection);
    
    
    // (C) Timeline Scroll Reveal
    const timelineItems = document.querySelectorAll('.timeline-item');
    
    const timelineObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
    
    timelineItems.forEach(item => timelineObserver.observe(item));
    
    
    // (D) Skills Progress Loader triggers
    const skillsSection = document.querySelector('.skills-section');
    const progressBars = document.querySelectorAll('.progress-bar');
    let skillsTriggered = false;
    
    const skillsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !skillsTriggered) {
                skillsTriggered = true;
                progressBars.forEach(bar => {
                    bar.style.transform = 'scaleX(1)';
                });
            }
        });
    }, { threshold: 0.1 });
    
    if (skillsSection) skillsObserver.observe(skillsSection);
    
    
    // --- 5. Glassmorphism Contact Form Handling ---
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');
    const submitBtn = document.getElementById('submitBtn');
    
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Visual sending state
        submitBtn.disabled = true;
        submitBtn.innerHTML = `Sending... <i class="fas fa-spinner fa-spin"></i>`;
        formStatus.textContent = '';
        formStatus.className = 'form-status';
        
        // Gather values (for demonstrating capture)
        const nameVal = document.getElementById('name').value;
        const emailVal = document.getElementById('email').value;
        const subjectVal = document.getElementById('subject').value;
        const messageVal = document.getElementById('message').value;
        
        // Simulate asynchronous secure API dispatch
        setTimeout(() => {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `Send Message <i class="fas fa-paper-plane"></i>`;
            
            // Show Success Notification
            formStatus.textContent = `Thank you, ${nameVal}! Your message has been sent successfully.`;
            formStatus.classList.add('success');
            
            // Reset form inputs
            contactForm.reset();
            
            // Clear status after 5 seconds
            setTimeout(() => {
                formStatus.style.opacity = '0';
                setTimeout(() => {
                    formStatus.textContent = '';
                    formStatus.style.opacity = '1';
                    formStatus.className = 'form-status';
                }, 400);
            }, 5000);
            
        }, 1800);
    });
    
    
    // --- 6. Active Glass Header Scroll Animation ---
    window.addEventListener('scroll', () => {
        const header = document.querySelector('.navbar');
        if (window.scrollY > 50) {
            header.style.padding = '10px 0';
            header.style.background = 'rgba(3, 7, 18, 0.9)';
            header.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.4)';
        } else {
            header.style.padding = '20px 0';
            header.style.background = 'rgba(3, 7, 18, 0.75)';
            header.style.boxShadow = 'none';
        }
    });

});
