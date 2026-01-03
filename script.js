
const TELEGRAM_BOT_TOKEN = '8525203613:AAHVs6QQz00JkjvVruRHgGj4DvlnttaXArA';
const TELEGRAM_CHAT_ID = '5548385115';

function generateOrderNumber() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `#${timestamp.toString().slice(-6)}${random}`;
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    document.querySelectorAll('.cart-count').forEach(countEl => {
        countEl.textContent = totalItems;
    });
}

function renderCartPage() {
    const cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
    const cartPageItems = document.getElementById('cartPageItems');
    const summaryItems = document.getElementById('summaryItems');
    const summaryTotal = document.getElementById('summaryTotal');
    
    if (!cartPageItems) return;
    
    cartPageItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartPageItems.innerHTML = `
            <div class="cart-empty-message">
                <p>Ваша корзина пуста</p>
                <p><a href="products.html">Перейти к товарам →</a></p>
            </div>
        `;
        if (summaryItems) summaryItems.textContent = '0 ₽';
        if (summaryTotal) summaryTotal.textContent = '0 ₽';
        return;
    }
    
    let itemsTotal = 0;
    
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        itemsTotal += itemTotal;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-page-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <h3>${item.name}</h3>
                <div class="cart-item-price">${item.price.toLocaleString('ru-RU')} ₽/шт</div>
            </div>
            <div class="cart-item-controls">
                <button class="quantity-btn decrease" data-id="${item.id}">-</button>
                <span class="quantity">${item.quantity}</span>
                <button class="quantity-btn increase" data-id="${item.id}">+</button>
            </div>
            <div class="cart-item-total">${itemTotal.toLocaleString('ru-RU')} ₽</div>
            <button class="cart-item-remove" data-id="${item.id}">
                <i class="fas fa-trash"></i>
            </button>
        `;
        cartPageItems.appendChild(cartItem);
    });
    
    if (summaryItems) summaryItems.textContent = itemsTotal.toLocaleString('ru-RU') + ' ₽';
    if (summaryTotal) summaryTotal.textContent = itemsTotal.toLocaleString('ru-RU') + ' ₽';
    
    document.querySelectorAll('.quantity-btn.decrease').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            decreaseQuantity(id);
        });
    });
    
    document.querySelectorAll('.quantity-btn.increase').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            increaseQuantity(id);
        });
    });
    
    document.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            removeFromCart(id);
        });
    });
}

function increaseQuantity(productId) {
    let cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        item.quantity += 1;
        localStorage.setItem('jumpmanCart', JSON.stringify(cart));
        updateCartCount();
        showNotification('Количество увеличено');
        
        if (window.location.pathname.includes('cart.html')) {
            renderCartPage();
        }
    }
}

function decreaseQuantity(productId) {
    let cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        if (item.quantity > 1) {
            item.quantity -= 1;
            localStorage.setItem('jumpmanCart', JSON.stringify(cart));
            updateCartCount();
            showNotification('Количество уменьшено');
        } else {
            removeFromCart(productId);
            return;
        }
        
        if (window.location.pathname.includes('cart.html')) {
            renderCartPage();
        }
    }
}

function removeFromCart(productId) {
    let cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('jumpmanCart', JSON.stringify(cart));
    updateCartCount();
    showNotification('Товар удален из корзины');
    
    if (window.location.pathname.includes('cart.html')) {
        renderCartPage();
    }
}

function addToCart(productId, productName, productPrice) {
    let cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
    const price = parseFloat(productPrice);
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: productId,
            name: productName,
            price: price,
            quantity: 1
        });
    }
    
    localStorage.setItem('jumpmanCart', JSON.stringify(cart));
    updateCartCount();
    showNotification('Товар добавлен в корзину');
}

function sendOrderToTelegram(orderDetails) {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
        console.warn('Настройки Telegram бота не заполнены.');
        return;
    }
    
    const itemsText = orderDetails.items.map(item => 
        `• ${item.name} - ${item.quantity} шт. x ${item.price.toLocaleString('ru-RU')} ₽ = ${(item.quantity * item.price).toLocaleString('ru-RU')} ₽`
    ).join('\n');
    
    const message = `
🛒 НОВЫЙ ЗАКАЗ С САЙТА JUMPMAN
📦 Номер заказа: ${orderDetails.orderNumber}

👤 Имя: ${orderDetails.name}
📞 Телефон: ${orderDetails.phone}
📧 Email: ${orderDetails.email || 'не указан'}
🚚 Доставка: ${orderDetails.delivery}
💬 Комментарий: ${orderDetails.comment || 'нет'}

📦 ТОВАРЫ:
${itemsText}

💰 ИТОГО: ${orderDetails.total}
🕐 Время заказа: ${orderDetails.timestamp}

📍 Производство: Москва
👉 Свяжитесь с клиентом для уточнения деталей!
    `.trim();
    
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    
    fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: message,
            parse_mode: 'HTML'
        })
    }).catch(error => console.error('Ошибка отправки в Telegram:', error));
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 10);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(150%)';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const digits = phone.replace(/\D/g, '');
    return digits.length === 11;
}

function formatPhoneNumber(phone) {
    let x = phone.replace(/\D/g, '').match(/(\d{0,1})(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})/);
    return !x[2] ? x[1] : '+7 (' + x[2] + (x[3] ? ') ' + x[3] : '') + (x[4] ? '-' + x[4] : '') + (x[5] ? '-' + x[5] : '');
}

document.addEventListener('DOMContentLoaded', function() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    const themeToggle = document.getElementById('themeToggle');
    const scrollToTop = document.getElementById('scrollToTop');
    const orderConfirmation = document.getElementById('orderConfirmation');
    const closeConfirmation = document.getElementById('closeConfirmation');
    const orderNumber = document.getElementById('orderNumber');
    const addToCartBtns = document.querySelectorAll('.add-to-cart');
    const orderModal = document.getElementById('orderModal');
    const cancelOrder = document.getElementById('cancelOrder');
    const submitOrder = document.getElementById('submitOrder');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const contactForm = document.getElementById('contactForm');
    const contactConfirmation = document.getElementById('contactConfirmation');
    
    updateCartCount();
    
    if (window.location.pathname.includes('cart.html')) {
        renderCartPage();
    }
    
    if (addToCartBtns.length > 0) {
        addToCartBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const productId = this.getAttribute('data-id');
                const productName = this.getAttribute('data-name');
                const productPrice = this.getAttribute('data-price');
                
                addToCart(productId, productName, productPrice);
            });
        });
    }
    
    if (typeof Swiper !== 'undefined' && document.querySelector('.halls-slider')) {
        const swiper = new Swiper('.halls-slider', {
            loop: true,
            autoplay: {
                delay: 5000,
                disableOnInteraction: false,
            },
            pagination: {
                el: '.swiper-pagination',
                clickable: true,
            },
            navigation: {
                nextEl: '.swiper-button-next',
                prevEl: '.swiper-button-prev',
            },
            effect: 'fade',
            fadeEffect: {
                crossFade: true
            },
            speed: 800
        });
    }
    
    window.addEventListener('scroll', function() {
        const header = document.querySelector('.header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        if (window.scrollY > 300) {
            scrollToTop.classList.add('show');
        } else {
            scrollToTop.classList.remove('show');
        }
        
        document.querySelectorAll('.parallax').forEach(section => {
            const scrolled = window.pageYOffset;
            const rate = scrolled * -0.5;
            section.style.transform = 'translate3d(0px, ' + rate + 'px, 0px)';
        });
    });
    
    if (mobileMenuBtn && navMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenuBtn.classList.toggle('active');
            navMenu.classList.toggle('show');
            document.body.style.overflow = navMenu.classList.contains('show') ? 'hidden' : '';
        });
        
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenuBtn.classList.remove('active');
                navMenu.classList.remove('show');
                document.body.style.overflow = '';
            });
        });
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const icon = themeToggle.querySelector('i');
            if (document.body.classList.contains('dark-theme')) {
                icon.classList.remove('fa-moon');
                icon.classList.add('fa-sun');
                localStorage.setItem('theme', 'dark');
            } else {
                icon.classList.remove('fa-sun');
                icon.classList.add('fa-moon');
                localStorage.setItem('theme', 'light');
            }
        });
        
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            const icon = themeToggle.querySelector('i');
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        }
    }
    
    if (scrollToTop) {
        scrollToTop.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    
    if (closeConfirmation) {
        closeConfirmation.addEventListener('click', () => {
            orderConfirmation.classList.remove('show');
            document.body.style.overflow = '';
        });
    }
    
    function showOrderModal() {
        const cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
        if (cart.length === 0) {
            showNotification('Корзина пуста');
            return;
        }
        
        if (orderModal) {
            orderModal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    }
    
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', showOrderModal);
    }
    
    if (cancelOrder) {
        cancelOrder.addEventListener('click', () => {
            if (orderModal) {
                orderModal.classList.remove('show');
                document.body.style.overflow = '';
            }
        });
    }
    
    if (submitOrder) {
        submitOrder.addEventListener('click', function() {
            const name = document.getElementById('orderName')?.value.trim() || '';
            const phone = document.getElementById('orderPhone')?.value.trim() || '';
            const email = document.getElementById('orderEmail')?.value.trim() || '';
            const delivery = document.getElementById('orderDelivery')?.value || '';
            const comment = document.getElementById('orderComment')?.value.trim() || '';
            
            if (!name || !phone || !delivery) {
                showNotification('Пожалуйста, заполните обязательные поля');
                return;
            }
            
            if (!validatePhone(phone)) {
                showNotification('Введите корректный номер телефона');
                return;
            }
            
            const cart = JSON.parse(localStorage.getItem('jumpmanCart')) || [];
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const orderNum = generateOrderNumber();
            const orderDetails = {
                orderNumber: orderNum,
                name: name,
                phone: phone,
                email: email,
                delivery: delivery,
                comment: comment,
                items: cart,
                total: total.toLocaleString('ru-RU') + ' ₽',
                timestamp: new Date().toLocaleString('ru-RU')
            };
            
            if (orderNumber) orderNumber.textContent = orderNum;
            if (orderConfirmation) orderConfirmation.classList.add('show');
            
            sendOrderToTelegram(orderDetails);
            
            localStorage.removeItem('jumpmanCart');
            updateCartCount();
            
            if (orderModal) orderModal.classList.remove('show');
            
            if (window.location.pathname.includes('cart.html')) {
                renderCartPage();
            }
        });
    }
    
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('input', function(e) {
            let x = e.target.value.replace(/\D/g, '').match(/(\d{0,1})(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})/);
            e.target.value = !x[2] ? x[1] : '+7 (' + x[2] + (x[3] ? ') ' + x[3] : '') + (x[4] ? '-' + x[4] : '') + (x[5] ? '-' + x[5] : '');
        });
    });
    
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const name = document.getElementById('name')?.value.trim() || '';
            const email = document.getElementById('email')?.value.trim() || '';
            const message = document.getElementById('message')?.value.trim() || '';
            
            let valid = true;
            
            if (!name || name.length < 2) {
                showNotification('Введите корректное имя');
                valid = false;
            }
            
            if (!email || !validateEmail(email)) {
                showNotification('Введите корректный email');
                valid = false;
            }
            
            if (!message || message.length < 10) {
                showNotification('Сообщение должно содержать минимум 10 символов');
                valid = false;
            }
            
            if (valid) {
                const formData = new FormData(this);
                sendContactFormToTelegram(formData);
                
                if (contactConfirmation) {
                    contactConfirmation.classList.add('show');
                    document.body.style.overflow = 'hidden';
                } else {
                    showNotification('Сообщение отправлено!');
                }
                
                contactForm.reset();
            }
        });
    }
    
    const modalCloses = document.querySelectorAll('.modal-close, .modal-close-btn');
    modalCloses.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {    
                modal.classList.remove('show');
                document.body.style.overflow = '';
            }
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.remove('show');
            document.body.style.overflow = '';
        }
    });
    
    const animateOnScroll = () => {
        const elements = document.querySelectorAll('.feature-card, .product-card, .training-card, .trainer-card, .hall-card');
        
        elements.forEach(element => {
            const elementPosition = element.getBoundingClientRect().top;
            const screenPosition = window.innerHeight / 1.2;
            
            if (elementPosition < screenPosition) {
                element.style.opacity = '1';
                element.style.transform = 'translateY(0)';
            }
        });
    };
    
    window.addEventListener('scroll', animateOnScroll);
    animateOnScroll();
});

function sendContactFormToTelegram(formData) {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
    
    const message = `
📨 НОВОЕ СООБЩЕНИЕ С САЙТА JUMPMAN

👤 Имя: ${formData.get('name')}
📧 Email: ${formData.get('email')}
📞 Телефон: ${formData.get('phone') || 'не указан'}
🏢 Зал: ${formData.get('hall') || 'не указан'}
💬 Сообщение: ${formData.get('message')}
    `.trim();
    
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    
    fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: message,
            parse_mode: 'HTML'
        })
    }).catch(error => console.error('Ошибка отправки формы в Telegram:', error));
}