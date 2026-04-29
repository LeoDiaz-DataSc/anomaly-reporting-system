/**
 * Módulo de chat para la aplicación CFEwEB
 * Maneja la comunicación en tiempo real entre usuarios
 */

const ChatModule = {
    // Intervalo de actualización del chat (en ms, usando la configuración centralizada)
    get updateInterval() {
        return AppConfig ? AppConfig.refreshIntervals.chat : 5000;
    },
    
    // ID del intervalo para limpieza
    intervalId: null,
    
    // Último ID de mensaje recuperado
    lastMessageId: 0,
    
    // Datos de mensajes
    messages: [],
    
    /**
     * Inicializa el módulo de chat
     */
    init: function() {
        // Configurar el evento para enviar mensajes
        const sendBtn = document.getElementById('btnSendMessage');
        const messageInput = document.getElementById('messageInput');
        
        if (sendBtn && messageInput) {
            // Evento de clic en el botón de enviar
            sendBtn.addEventListener('click', () => {
                const message = messageInput.value.trim();
                if (message) {
                    this.sendMessage(message);
                    messageInput.value = '';
                }
            });
            
            // Evento de tecla Enter en el input de mensaje
            messageInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const message = messageInput.value.trim();
                    if (message) {
                        this.sendMessage(message);
                        messageInput.value = '';
                        e.preventDefault();
                    }
                }
            });
        }
        
        // Cargar mensajes iniciales
        this.loadMessages();
        
        // Configurar actualización periódica
        this.startUpdateInterval();
    },
    
    /**
     * Inicia el intervalo de actualización del chat
     */
    startUpdateInterval: function() {
        // Limpiar intervalo anterior si existe
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }
        
        // Crear nuevo intervalo
        this.intervalId = setInterval(() => {
            this.loadMessages();
        }, this.updateInterval);
    },
    
    /**
     * Detiene el intervalo de actualización del chat
     */
    stopUpdateInterval: function() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    },
    
    /**
     * Carga los mensajes del chat desde la API
     */
    loadMessages: function() {
        // Si no hay autenticación, no continuar
        if (!Auth.isAuthenticated()) return;
        
        // URL de la API para obtener mensajes
        const url = AppConfig.buildQuery('chat');
        
        // Realizar la solicitud a la API
        fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${Auth.getToken()}`
            }
        })
        .then(async response => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const text = await response.text();
            return text ? JSON.parse(text) : {};
        })
        .then(data => {
            if (data.status !== 'success') {
                console.error('Error al cargar mensajes:', data.message);
                return;
            }

            // Aceptar distintos formatos de respuesta (array directo o {messages:[]})
            let raw = [];
            if (Array.isArray(data.data)) {
                raw = data.data;
            } else if (data.data && Array.isArray(data.data.messages)) {
                raw = data.data.messages;
            }

            // Normalizar cada mensaje a {id,user_id,user_name,message,created_at}
            const normalized = raw.map(m => ({
                id: m.id,
                user_id: m.user_id ?? (m.sender?.id ?? m.sender_id ?? null),
                user_name: m.user_name ?? (m.sender?.username ?? m.sender_username ?? 'Usuario'),
                message: m.message,
                created_at: m.created_at
            }));

            // Verificar si hay nuevos
            const newMessages = normalized.filter(msg => msg.id > this.lastMessageId);
            if (newMessages.length === 0) return;

            this.lastMessageId = Math.max(...normalized.map(m => m.id));
            this.messages = normalized;

            this.renderMessages();
            this.updateUsersList();
        })
        .catch(error => {
            console.error('Error de conexión al cargar mensajes:', error.message || error);
        });
    },
    
    /**
     * Renderiza los mensajes en el contenedor de chat
     */
    renderMessages: function() {
        const chatContainer = document.getElementById('chatMessages');
        if (!chatContainer) return;
        
        // Recordar la posición de scroll actual
        const isScrolledToBottom = chatContainer.scrollHeight - chatContainer.clientHeight <= chatContainer.scrollTop + 10;
        
        // Vaciar el contenedor
        chatContainer.innerHTML = '';
        
        // Obtener ID del usuario actual
        const currentUserId = Auth.getUserId();
        
        // Renderizar cada mensaje
        this.messages.forEach(message => {
            const isMine = message.user_id === currentUserId;
            
            // Crear el elemento del mensaje
            const messageDiv = document.createElement('div');
            messageDiv.className = `chat-message ${isMine ? 'message-sent' : 'message-received'}`;
            
            // Formatear la fecha
            // Interpretar la fecha como UTC y luego convertirla a la zona America/Mexico_City (UTC-06)
            const isoDateStr = message.created_at.replace(' ', 'T') + 'Z';
            const messageDate = new Date(isoDateStr);
            const formattedDate = messageDate.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' }) +
                                ' ' + messageDate.toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City' });
            
            // Crear el contenido del mensaje
            messageDiv.innerHTML = `
                <div class="message-header">
                    <span class="message-sender">${isMine ? 'Yo' : (message.user_name || 'Usuario')}</span>
                    <span class="message-time">${formattedDate}</span>
                </div>
                <div class="message-content">${message.message}</div>
            `;
            
            // Añadir el mensaje al contenedor
            chatContainer.appendChild(messageDiv);
        });
        
        // Si estaba desplazado hasta abajo, mantenerlo así después de añadir nuevos mensajes
        if (isScrolledToBottom) {
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }
    },
    
    /**
     * Actualiza la lista de usuarios conectados
     */
    updateUsersList: function() {
        const usersListEl = document.getElementById('usersList');
        if (!usersListEl) return;
        
        // Obtener lista de usuarios únicos de los mensajes
        const uniqueUsers = {};
        this.messages.forEach(message => {
            if (message.user_id && message.user_name) {
                uniqueUsers[message.user_id] = message.user_name;
            }
        });
        
        // Vaciar la lista
        usersListEl.innerHTML = '';
        
        // Si no hay usuarios
        if (Object.keys(uniqueUsers).length === 0) {
            usersListEl.innerHTML = '<li class="list-group-item">No hay usuarios conectados</li>';
            return;
        }
        
        // Añadir cada usuario a la lista
        Object.entries(uniqueUsers).forEach(([userId, userName]) => {
            const isCurrentUser = userId === Auth.getUserId();
            
            const userItem = document.createElement('li');
            userItem.className = 'list-group-item d-flex justify-content-between align-items-center';
            
            userItem.innerHTML = `
                ${userName} ${isCurrentUser ? '<span class="text-primary">(Tú)</span>' : ''}
                <span class="badge bg-success rounded-pill">
                    <i class="fas fa-circle fa-sm"></i>
                </span>
            `;
            
            usersListEl.appendChild(userItem);
        });
    },
    
    /**
     * Envía un mensaje al chat
     * @param {string} message - Contenido del mensaje
     */
    sendMessage: function(message) {
        // Si no hay autenticación, no continuar
        if (!Auth.isAuthenticated()) return;
        
        // Validar mensaje
        if (!message || message.trim() === '') return;
        
        // Desactivar botón de envío
        const sendBtn = document.getElementById('btnSendMessage');
        const messageInput = document.getElementById('messageInput');
        
        if (sendBtn) {
            sendBtn.disabled = true;
            sendBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>';
        }
        
        // URL de la API para enviar mensajes
        const url = AppConfig.buildQuery('chat');
        
        // Datos para la solicitud
        const data = {
            message: message.trim()
        };
        
        // Realizar la solicitud a la API
        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${Auth.getToken()}`
            },
            body: JSON.stringify(data)
        })
        .then(async response => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const text = await response.text();
            return text ? JSON.parse(text) : {};
        })
        .then(data => {
            // Reactivar botón de envío
            if (sendBtn) {
                sendBtn.disabled = false;
                sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar';
            }
            
            if (data.status === 'success') {
                // Limpiar el input de mensaje
                if (messageInput) messageInput.value = '';
                
                // Cargar mensajes actualizados inmediatamente
                this.loadMessages();
            } else {
                alert('Error al enviar el mensaje: ' + (data.message || 'Error desconocido'));
            }
        })
        .catch(error => {
            // Reactivar botón de envío
            if (sendBtn) {
                sendBtn.disabled = false;
                sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar';
            }
            
            alert('Error de conexión al enviar el mensaje');
            console.error('Error al enviar mensaje:', error);
        });
    }
};

// Al cargar el documento, inicializar el módulo de chat
document.addEventListener('DOMContentLoaded', function() {
    // Se inicializará desde main.js
});
