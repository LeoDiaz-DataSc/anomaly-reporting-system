    /**
     * Módulo de reportes para la aplicación CFEwEB
     * Maneja la visualización, filtrado y exportación de reportes
     */

    const ReportsModule = {
        // ---------- Utilidades ----------
        /**
         * Convierte una cadena 'YYYY-MM-DD HH:mm:ss' (UTC) a objeto Date en zona America/Mexico_City
         * @param {string} dateStr
         */
        parseUtcToMx: function(dateStr){
            if(!dateStr) return null;
            return new Date(dateStr.replace(' ', 'T') + 'Z');
        },

        // Datos actuales de reportes
        reportsData: [],
        
        // Paginación actual
        currentPage: 1,
        totalPages: 1,
        itemsPerPage: 10,
        
        /**
         * Inicializa el módulo de reportes
         */
        init: function() {
            // Configura los eventos para el filtrado
            const filterBtn = document.getElementById('btnApplyReportFilter');
            if (filterBtn) {
                filterBtn.addEventListener('click', () => this.loadReports());
            }
            
            // Configura el evento para exportar a Excel
            const exportBtn = document.getElementById('btnExportXlsx');
            if (exportBtn) {
                exportBtn.addEventListener('click', () => this.exportToExcel());
            }
            // Botón para refrescar lista
            const refreshBtn = document.getElementById('btnRefreshReports');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => this.loadReports());
            }
            
            // Inicialmente carga todos los reportes
            this.loadReports();
        },
        
        /**
         * Carga los reportes desde la API con filtros opcionales
         */
        loadReports: function() {
            // Si no hay autenticación, no continuar
            if (!Auth.isAuthenticated()) return;
            
            // Obtener valores de los filtros
            const dateFromEl = document.getElementById('dateFromFilter');
            const dateToEl = document.getElementById('dateToFilter');
            const statusEl = document.getElementById('statusFilterReports');
            
            const dateFrom = dateFromEl ? dateFromEl.value : '';
            const dateTo = dateToEl ? dateToEl.value : '';
            const status = statusEl ? statusEl.value : '';
            
            // Mostrar indicador de carga
            const tableBody = document.getElementById('reportsTableBody');
            if (tableBody) {
                tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';
            }
            
            // URL de la API para obtener reportes usando la configuración centralizada
            let url = AppConfig.buildQuery('reports');
            
            // Realizar la solicitud a la API
            fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${Auth.getToken()}`
                }
            })
            .then(response => response.json())
            .then(data => {
                let reportsArray = [];
                if (data.status === 'success') {
                    if (Array.isArray(data.data)) {
                        reportsArray = data.data;
                    } else if (data.data && Array.isArray(data.data.reports)) {
                        reportsArray = data.data.reports; // compatibilidad
                    }
                }
                if (reportsArray.length > 0) {
                    // Aplicar filtros localmente
                    let filteredData = reportsArray;
                    
                    // Filtrar por fecha de inicio
                    if (dateFrom) {
                        const fromDate = new Date(dateFrom);
                        filteredData = filteredData.filter(report => {
                            const reportDate = this.parseUtcToMx(report.created_at);
                            return reportDate >= fromDate;
                        });
                    }
                    
                    // Filtrar por fecha de fin
                    if (dateTo) {
                        const toDate = new Date(dateTo);
                        // Ajustar a final del día
                        toDate.setHours(23, 59, 59, 999);
                        filteredData = filteredData.filter(report => {
                            const reportDate = this.parseUtcToMx(report.created_at);
                            return reportDate <= toDate;
                        });
                    }
                    
                    // Filtrar por estado
                    if (status) {
                        filteredData = filteredData.filter(report => report.status === status);
                    }
                    
                    // Guardar datos filtrados
                    this.reportsData = filteredData;
                    
                    // Calcular paginación
                    this.totalPages = Math.ceil(filteredData.length / this.itemsPerPage);
                    this.currentPage = 1;
                    
                    // Renderizar tabla y paginación
                    this.renderTable();
                    this.renderPagination();
                } else {
                    if (tableBody) {
                        tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-danger">Error al cargar los reportes</td></tr>';
                    }
                    console.error('Error al cargar reportes:', data.message);
                }
            })
            .catch(error => {
                if (tableBody) {
                    tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-danger">Error de conexión</td></tr>';
                }
                console.error('Error de conexión al cargar reportes:', error);
            });
        },
        
        /**
         * Renderiza la tabla de reportes
         */
        renderTable: function() {
            const tableBody = document.getElementById('reportsTableBody');
            if (!tableBody) return;
            
            // Limpiar tabla
            tableBody.innerHTML = '';
            
            // Calcular índices para la página actual
            const startIndex = (this.currentPage - 1) * this.itemsPerPage;
            const endIndex = Math.min(startIndex + this.itemsPerPage, this.reportsData.length);
            
            // Si no hay datos
            if (this.reportsData.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4">No se encontraron reportes con los filtros aplicados</td></tr>';
                return;
            }
            
            // Mostrar los reportes de la página actual
            for (let i = startIndex; i < endIndex; i++) {
                const report = this.reportsData[i];
                const row = document.createElement('tr');
                
                // Determinar la clase del badge según el estado
                let badgeClass = 'badge-pending';
                if (report.status === 'En proceso') {
                    badgeClass = 'badge-in-progress';
                } else if (report.status === 'Completado') {
                    badgeClass = 'badge-completed';
                }
                
                // Calcular coordenadas de forma segura
                const latVal = parseFloat(report.latitude ?? (report.location && report.location.latitude));
                const lonVal = parseFloat(report.longitude ?? (report.location && report.location.longitude));
                const coordsDisplay = (!isNaN(latVal) && !isNaN(lonVal)) ? `${latVal.toFixed(6)}, ${lonVal.toFixed(6)}` : 'No disponible';
                
                // Determinar acciones según rol
                const currentRole = (Auth.getUser()?.role || '').toUpperCase();
                const canDelete = ['JEFE_AREA','PROFESIONISTA','SOBRESTANTE'].includes(currentRole);
                const actionsHTML = `<button class="btn btn-sm btn-primary" onclick="ReportsModule.showDetailModal(${report.id})"><i class="fas fa-eye"></i></button>${canDelete ? `<button class="btn btn-sm btn-danger ms-1" onclick="ReportsModule.confirmDelete(${report.id})"><i class="fas fa-trash-alt"></i></button>` : ''}`;

                // Crear el contenido de la fila
                row.innerHTML = `
                    <td>${report.id}</td>
                    <td>${report.matricula || 'N/A'}</td>
                    <td>${report.anomaly_name || (report.anomalia && report.anomalia.name) || report.anomalia_nombre || 'N/A'}</td>
                    <td>${(report.description || report.descripcion) ? ((report.description || report.descripcion).substring(0,30) + ((report.description || report.descripcion).length > 30 ? '...' : '')) : 'N/A'}</td>
                    <td>${coordsDisplay}</td>
                    <td><span class="badge ${badgeClass}">${report.status || 'Pendiente'}</span></td>
                    <td>${report.created_at ? ReportsModule.parseUtcToMx(report.created_at).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' }) : 'N/A'}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="ReportsModule.showDetailModal(${report.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                `;
                
                // Reemplazar columna de acciones con el HTML según rol
                row.querySelector('td:last-child').innerHTML = actionsHTML;
                tableBody.appendChild(row);
            }
        },
        
        /**
         * Renderiza la paginación
         */
        renderPagination: function() {
            const paginationEl = document.getElementById('reportsPagination');
            if (!paginationEl) return;
            
            // Limpiar paginación
            paginationEl.innerHTML = '';
            
            // Si hay una sola página, no mostrar paginación
            if (this.totalPages <= 1) return;
            
            // Crear elemento de navegación
            const nav = document.createElement('nav');
            nav.setAttribute('aria-label', 'Paginación de reportes');
            
            const ul = document.createElement('ul');
            ul.className = 'pagination';
            
            // Botón anterior
            const prevLi = document.createElement('li');
            prevLi.className = `page-item ${this.currentPage === 1 ? 'disabled' : ''}`;
            prevLi.innerHTML = `
                <a class="page-link" href="#" aria-label="Anterior" ${this.currentPage !== 1 ? `onclick="ReportsModule.goToPage(${this.currentPage - 1}); return false;"` : ''}>
                    <span aria-hidden="true">&laquo;</span>
                </a>
            `;
            ul.appendChild(prevLi);
            
            // Páginas
            for (let i = 1; i <= this.totalPages; i++) {
                // Limitar el número de botones de página
                if (this.totalPages > 7) {
                    if (i !== 1 && i !== this.totalPages && (i < this.currentPage - 1 || i > this.currentPage + 1)) {
                        if (i === 2 || i === this.totalPages - 1) {
                            const ellipsisLi = document.createElement('li');
                            ellipsisLi.className = 'page-item disabled';
                            ellipsisLi.innerHTML = '<a class="page-link" href="#">...</a>';
                            ul.appendChild(ellipsisLi);
                        }
                        continue;
                    }
                }
                
                const pageLi = document.createElement('li');
                pageLi.className = `page-item ${this.currentPage === i ? 'active' : ''}`;
                pageLi.innerHTML = `
                    <a class="page-link" href="#" onclick="ReportsModule.goToPage(${i}); return false;">${i}</a>
                `;
                ul.appendChild(pageLi);
            }
            
            // Botón siguiente
            const nextLi = document.createElement('li');
            nextLi.className = `page-item ${this.currentPage === this.totalPages ? 'disabled' : ''}`;
            nextLi.innerHTML = `
                <a class="page-link" href="#" aria-label="Siguiente" ${this.currentPage !== this.totalPages ? `onclick="ReportsModule.goToPage(${this.currentPage + 1}); return false;"` : ''}>
                    <span aria-hidden="true">&raquo;</span>
                </a>
            `;
            ul.appendChild(nextLi);
            
            nav.appendChild(ul);
            paginationEl.appendChild(nav);
        },
        
        /**
         * Navega a una página específica
         * @param {number} page - Número de página
         */
        goToPage: function(page) {
            if (page < 1 || page > this.totalPages) return;
            this.currentPage = page;
            this.renderTable();
            this.renderPagination();
        },
        
        /**
         * Muestra el modal con los detalles de un reporte
         * @param {number} reportId - ID del reporte
         */
        showDetailModal: function(reportId) {
            // Si no hay autenticación, no continuar
            if (!Auth.isAuthenticated()) return;
            
            // Obtener elementos del modal
            const modal = document.getElementById('reportDetailModal');
            const modalTitle = document.getElementById('reportDetailModalLabel');
            const modalContent = document.getElementById('reportDetailContent');
            
            if (!modal || !modalContent) return;
            
            // Mostrar indicador de carga
            modalContent.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
            
            // Mostrar el modal
            const bsModal = new bootstrap.Modal(modal);
            bsModal.show();
            
            // URL de la API para obtener detalles del reporte
            const url = AppConfig.buildQuery('reports', reportId);
            
            // Realizar la solicitud a la API
            fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${Auth.getToken()}`
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.status === 'success' && data.data) {
                    const report = data.data;
                    // --- Normalizar campos para distintos formatos de API ---
                    const groupName = report.group_name 
                        || (report.grupo && (report.grupo.name || report.grupo.nombre))
                        || report.grupo_nombre
                        || report.type_name
                        || report.categoria
                        || 'No especificado';
                    const anomalyName = report.anomaly_name
                        || (report.anomalia && (report.anomalia.name || report.anomalia.nombre))
                        || report.anomalia_nombre
                        || report.tipo_anomalia
                        || report.defect_type
                        || 'No especificada';
                    const materialName = report.material_name
                        || (report.material && (report.material.name || report.material.nombre))
                        || report.material_nombre
                        || report.tipo_material
                        || 'No especificado';
                    const latitude = report.latitude ?? (report.location && report.location.latitude);
                    const longitude = report.longitude ?? (report.location && report.location.longitude);
                    const userName = report.user_name || (report.user && report.user.username) || report.username || 'Desconocido';
                    const description = report.description || report.descripcion || '';
                    // Obtener path / url de la imagen
                    let imagePath = report.image_path;
                    if (!imagePath && report.images && report.images.length) {
                        imagePath = report.images[0].image_path;
                    }
                    // Determinar la URL de la imagen
                    let imageUrl = null;
                    if (report.image_url) {
                        imageUrl = report.image_url;
                    } else if (report.images && report.images.length) {
                        // Preferir thumbnail_url si existe
                        const firstImg = report.images[0];
                        imageUrl = firstImg.thumbnail_url || firstImg.image_url || null;
                    } else if (imagePath) {
                        imageUrl = AppConfig.getApiBaseUrl() + '/' + imagePath.replace(/^\/+/, '');
                    }

                    
                    // Actualizar título del modal
                    if (modalTitle) {
                        modalTitle.textContent = `Detalles del Reporte #${report.id}`;
                    }
                    
                    // Determinar la clase del badge según el estado
                    let badgeClass = 'badge-pending';
                    if (report.status === 'En proceso') {
                        badgeClass = 'badge-in-progress';
                    } else if (report.status === 'Completado') {
                        badgeClass = 'badge-completed';
                    }
                    
                    // Generar contenido del modal
                    modalContent.innerHTML = `
                        <div class="row">
                            <div class="col-md-6">
                                <h6>Información General</h6>
                                <table class="table table-striped table-bordered">
                                    <tr>
                                        <th width="40%">ID</th>
                                        <td>${report.id}</td>
                                    </tr>
                                    <tr>
                                        <th>Matrícula</th>
                                        <td>${report.matricula || 'No especificada'}</td>
                                    </tr>
                                    <tr>
                                        <th>Estado</th>
                                        <td><span class="badge ${badgeClass}">${report.status || 'Pendiente'}</span></td>
                                    </tr>
                                    <tr>
                                        <th>Fecha de Creación</th>
                                        <td>${report.created_at ? new Date(report.created_at + 'Z').toLocaleString('es-MX', {timeZone: 'America/Mexico_City'}) : 'No disponible'}</td>
                                    </tr>
                                    <tr>
                                        <th>Última Actualización</th>
                                        <td>${report.updated_at ? new Date(report.updated_at + 'Z').toLocaleString('es-MX', {timeZone: 'America/Mexico_City'}) : 'No disponible'}</td>
                                    </tr>
                                </table>
                            </div>
                            <div class="col-md-6">
                                <h6>Detalles de la Anomalía</h6>
                                <table class="table table-striped table-bordered">
                                    <tr>
                                        <th width="40%">Grupo</th>
                                        <td>${groupName}</td>
                                    </tr>
                                    <tr>
                                        <th>Anomalía</th>
                                        <td>${anomalyName}</td>
                                    </tr>
                                    <tr>
                                        <th>Material</th>
                                        <td>${materialName}</td>
                                    </tr>
                                    <tr>
                                        <th>Coordenadas</th>
                                        <td>${latitude && longitude ? `${Number(latitude).toFixed(6)}, ${Number(longitude).toFixed(6)}` : 'No disponibles'}</td>
                                    </tr>
                                    <tr>
                                        <th>Reportado por</th>
                                        <td>${userName}</td>
                                    </tr>
                                </table>
                            </div>
                        </div>
                        
                        <div class="row mt-3">
                            <div class="col-12">
                                <h6>Descripción</h6>
                                <div class="p-3 bg-light rounded">
                                    ${description || 'No hay descripción disponible para este reporte.'}
                                </div>
                            </div>
                        </div>
                        
                        ${imageUrl ? `
                        <div class="row mt-3">
                            <div class="col-12">
                                <h6>Imagen</h6>
                                <div class="text-center">
                                    <img src="${imageUrl}" alt="Imagen del reporte" class="img-fluid rounded" style="max-height: 300px;">
                                </div>
                            </div>
                        </div>` : ''}
                        
                        ${report.latitude && report.longitude ? `
                        <div class="row mt-3">
                            <div class="col-12">
                                <h6>Ubicación</h6>
                                <div id="detailMap" style="height: 200px;"></div>
                            </div>
                        </div>` : ''}
                    `;
                    
                    // Si hay coordenadas, mostrar un pequeño mapa
                    if (latitude && longitude) {
                            // Si ya existe un mapa previo, eliminarlo para evitar el error "Map container is already initialized"
                            if (ReportsModule.detailMapInstance) {
                                ReportsModule.detailMapInstance.remove();
                                ReportsModule.detailMapInstance = null;
                            }
                        setTimeout(() => {
                            ReportsModule.detailMapInstance = L.map('detailMap').setView([latitude, longitude], 15);
                            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            }).addTo(ReportsModule.detailMapInstance);
                            
                            // Añadir marcador
                            L.marker([latitude, longitude]).addTo(ReportsModule.detailMapInstance)
                                .bindPopup(`Reporte #${report.id}`).openPopup();
                        }, 300);
                    }
                    
                    // Configurar botón de actualización de estado
                    const updateBtn = document.getElementById('btnUpdateStatus');
                    if (updateBtn) {
                        if (report.status === 'Completado') {
                            updateBtn.classList.add('d-none');
                        } else {
                            updateBtn.classList.remove('d-none');
                            updateBtn.textContent = report.status === 'Pendiente' ? 'Marcar En Proceso' : 'Marcar Completado';
                            updateBtn.onclick = () => this.updateReportStatus(report.id, report.status);
                        }
                        // Configurar botón de exportación
                        const exportBtn = document.getElementById('btnExportReport');
                        if (exportBtn) {
                            exportBtn.onclick = () => this.exportSingleToExcel(report.id);
                        }
                    }
                } else {
                    modalContent.innerHTML = '<div class="alert alert-danger">Error al cargar los detalles del reporte</div>';
                }
            })
            .catch(error => {
                modalContent.innerHTML = '<div class="alert alert-danger">Error de conexión al cargar los detalles</div>';
                console.error('Error al obtener detalles del reporte:', error);
            });
        },
        
        /**
         * Actualiza el estado de un reporte
         * @param {number} reportId - ID del reporte
         * @param {string} currentStatus - Estado actual del reporte
         */
        updateReportStatus: function(reportId, currentStatus) {
            // Si no hay autenticación, no continuar
            if (!Auth.isAuthenticated()) return;
            
            // Determinar el nuevo estado
            const newStatus = currentStatus === 'Pendiente' ? 'En proceso' : 'Completado';
            
            // URL de la API para actualizar el reporte
            const url = AppConfig.buildQuery('reports', reportId);
            
            // Datos para la actualización
            const data = {
                status: newStatus
            };
            
            // Desactivar el botón durante la actualización
            const updateBtn = document.getElementById('btnUpdateStatus');
            if (updateBtn) {
                updateBtn.disabled = true;
                updateBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Actualizando...';
            }
            
            // Realizar la solicitud a la API
            fetch(url, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${Auth.getToken()}`
                },
                body: JSON.stringify(data)
            })
            .then(response => response.json())
            .then(data => {
                if (data.status === 'success') {
                    // Cerrar el modal
                    const modal = bootstrap.Modal.getInstance(document.getElementById('reportDetailModal'));
                    if (modal) modal.hide();
                    
                    // Mostrar mensaje de éxito
                    alert('Estado del reporte actualizado correctamente');
                    
                    // Recargar reportes
                    this.loadReports();
                    
                    // Recargar mapa si está disponible
                    if (typeof MapModule !== 'undefined') {
                        MapModule.loadReportLocations();
                    }
                } else {
                    alert('Error al actualizar el estado: ' + (data.message || 'Error desconocido'));
                    
                    // Reactivar el botón
                    if (updateBtn) {
                        updateBtn.disabled = false;
                        updateBtn.textContent = currentStatus === 'Pendiente' ? 'Marcar En Proceso' : 'Marcar Completado';
                    }
                }
            })
            .catch(error => {
                alert('Error de conexión al actualizar el estado');
                console.error('Error al actualizar estado:', error);
                
                // Reactivar el botón
                if (updateBtn) {
                    updateBtn.disabled = false;
                    updateBtn.textContent = currentStatus === 'Pendiente' ? 'Marcar En Proceso' : 'Marcar Completado';
                }
            });
        },

        /**
         * Exporta los reportes a Excel con los filtros aplicados
         */
        exportToExcel: function() {
            if (!Auth.isAuthenticated()) return;

            const dateFrom = document.getElementById('dateFromFilter')?.value || '';
            const dateTo   = document.getElementById('dateToFilter')?.value || '';
            const status   = document.getElementById('statusFilterReports')?.value || '';

            let url = AppConfig.buildQuery('export', 'reports');
            const params = [];
            if (dateFrom) params.push(`start_date=${encodeURIComponent(dateFrom)}`);
            if (dateTo)   params.push(`end_date=${encodeURIComponent(dateTo)}`);
            if (status)   params.push(`status=${encodeURIComponent(status)}`);

            // Adjuntar token JWT como parte de la URL para evitar problemas con encabezados en window.open
            params.push(`token=${encodeURIComponent(Auth.getToken())}`);

            if (params.length) url += '&' + params.join('&');

            window.open(url, '_blank');
         },

        /**
         * Exporta un único reporte a Excel
         * @param {number} reportId - ID del reporte a exportar
         */
        exportSingleToExcel: function(reportId) {
            if (!Auth.isAuthenticated() || !reportId) return;
            let url = AppConfig.buildQuery('export', 'reports');
            url += `&id=${encodeURIComponent(reportId)}&token=${encodeURIComponent(Auth.getToken())}`;
            window.open(url, '_blank');
        },

        /**
         * Solicita confirmación y elimina un reporte
         */
        confirmDelete: function(reportId) {
            const role = (Auth.getUser()?.role || '').toUpperCase();
            if (!['JEFE_AREA','PROFESIONISTA','SOBRESTANTE'].includes(role)) {
                alert('No tiene permisos para eliminar este reporte');
                return;
            }
            if (confirm(`¿Está seguro de eliminar el reporte #${reportId}? Esta acción no se puede deshacer.`)) {
                this.deleteReport(reportId);
            }
        },

        /**
         * Llama a la API para eliminar el reporte
         */
        deleteReport: function(reportId) {
            if (!Auth.isAuthenticated()) return;

            const url = AppConfig.buildQuery('reports', reportId);

            fetch(url, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${Auth.getToken()}`
                }
            })
            .then(r => r.json())
            .then(data => {
                if (data.status === 'success') {
                    alert('Reporte eliminado correctamente');
                    this.loadReports();
                    if (typeof MapModule !== 'undefined') {
                        MapModule.loadReportLocations();
                    }
                } else {
                    alert('Error al eliminar: ' + (data.message || 'Error desconocido'));
                }
            })
            .catch(err => {
                console.error('Error eliminando reporte:', err);
                alert('Error de conexión al eliminar');
            });
        }

    };

    // Al cargar el documento, inicializar el módulo de reportes
    document.addEventListener('DOMContentLoaded', function() {
        // Se inicializará desde main.js
    });
