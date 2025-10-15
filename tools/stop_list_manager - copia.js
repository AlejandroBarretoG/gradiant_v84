(function() {
    'use strict';
    window.GradiantTools = window.GradiantTools || {};

    class StopListManager {
        constructor(container) {
            this.container = container;
            this.layer = null;
            this._draggedIndex = null;
            this._createUI();
            this._initEventListeners();
        }

        _createUI() {
            this.container.classList.add('stops-section');
            this.container.innerHTML = `
                <p class="section-title">PARADAS</p>
                <div class="stop-list"></div>
            `;
            this.listContainer = this.container.querySelector('.stop-list');
        }

        update(layer) {
            this.layer = layer;
            this.render();
        }

        render() {
            if (!this.layer) return;
            const { rgbToHex } = window.GradiantTools;

            this.listContainer.innerHTML = '';
            // Si la capa es de tipo 'pattern' o 'image', deshabilitar la lista detallada de stops
            const isNoColorStops = this.layer.type === 'pattern' || this.layer.type === 'image';
            this.container.classList.toggle('disabled', isNoColorStops);

            // Determinar qué stops mostrar (solo los dos extremos para Patrón/Imagen)
            let stopsToRender = this.layer.stops;
            if (isNoColorStops) {
                stopsToRender = [];
                if (this.layer.stops.length > 0) {
                    stopsToRender.push({ ...this.layer.stops[0], position: 0 });
                }
                if (this.layer.stops.length > 1) {
                    stopsToRender.push({ ...this.layer.stops[this.layer.stops.length - 1], position: 100 });
                } else if (this.layer.stops.length > 0) {
                    stopsToRender.push({ ...this.layer.stops[0], position: 100 });
                }
            }
            
            stopsToRender.forEach((stop, index) => {
                const itemEl = document.createElement('div');
                itemEl.className = 'stop-item';
                itemEl.dataset.index = index;
                itemEl.draggable = !isNoColorStops; // Hacer arrastrable solo si no es Patrón/Imagen

                if (index === this.layer.activeStopIndex) {
                    itemEl.classList.add('active');
                }

                const colorPreview = document.createElement('div');
                colorPreview.className = 'stop-color-preview';
                colorPreview.style.backgroundColor = `rgba(${stop.color.r}, ${stop.color.g}, ${stop.color.b}, ${stop.color.a})`;

                const hexInput = document.createElement('input');
                hexInput.type = 'text';
                hexInput.value = rgbToHex(stop.color.r, stop.color.g, stop.color.b);
                hexInput.dataset.index = index;
                hexInput.disabled = isNoColorStops; // Deshabilitar inputs si es Patrón/Imagen

                const posInput = document.createElement('input');
                posInput.type = 'number';
                posInput.value = stop.position;
                posInput.dataset.index = index;
                posInput.disabled = isNoColorStops; // Deshabilitar inputs si es Patrón/Imagen

                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'delete-stop';
                deleteBtn.innerHTML = '&times;';
                deleteBtn.dataset.index = index;
                deleteBtn.disabled = isNoColorStops; // Deshabilitar si es Patrón/Imagen
                
                // Ocultar botón de eliminar si el gradiente tiene solo 2 stops
                if (this.layer.stops.length <= 2 && !isNoColorStops) {
                    deleteBtn.style.visibility = 'hidden';
                }

                itemEl.append(colorPreview, hexInput, posInput, deleteBtn);
                this.listContainer.appendChild(itemEl);
            });
        }

        _initEventListeners() {
            // Eventos de Clic y Cambio (existentes)
            this.container.addEventListener('click', e => {
                const item = e.target.closest('.stop-item');
                if (!item || this.layer.type === 'pattern' || this.layer.type === 'image') return;
                
                const index = parseInt(item.dataset.index, 10);
                if (e.target.classList.contains('delete-stop')) {
                    this._dispatchEvent('stopListAction', { type: 'delete', index });
                } else {
                    this._dispatchEvent('stopListAction', { type: 'select', index });
                }
            });

            this.container.addEventListener('change', e => {
                if (!e.target.dataset.index || this.layer.type === 'pattern' || this.layer.type === 'image') return;
                
                const index = parseInt(e.target.dataset.index, 10);
                if (e.target.type === 'text') { // Input HEX
                    const color = window.GradiantTools.hexToRgb(e.target.value);
                    if(color) this._dispatchEvent('stopListAction', { type: 'changeColor', index, color });
                } else if (e.target.type === 'number') { // Input de Posición
                    const position = parseInt(e.target.value, 10);
                    this._dispatchEvent('stopListAction', { type: 'changePosition', index, position });
                }
            });

            // --- Nuevos Eventos de Arrastrar y Soltar ---
            this.listContainer.addEventListener('dragstart', e => {
                if (this.layer.type === 'pattern' || this.layer.type === 'image') return;
                if (e.target.classList.contains('stop-item')) {
                    this._draggedIndex = parseInt(e.target.dataset.index, 10);
                    e.target.classList.add('dragging');
                }
            });

            this.listContainer.addEventListener('dragend', e => {
                if (e.target.classList.contains('stop-item')) {
                    e.target.classList.remove('dragging');
                    this._draggedIndex = null;
                }
            });

            this.listContainer.addEventListener('dragover', e => {
                e.preventDefault(); // Necesario para permitir el 'drop'
                const targetItem = e.target.closest('.stop-item');
                if (targetItem && parseInt(targetItem.dataset.index, 10) !== this._draggedIndex) {
                     // Lógica para mostrar un indicador visual si se desea
                }
            });

            this.listContainer.addEventListener('drop', e => {
                e.preventDefault();
                if (this.layer.type === 'pattern' || this.layer.type === 'image') return;

                const targetItem = e.target.closest('.stop-item');
                if (targetItem) {
                    const droppedOnIndex = parseInt(targetItem.dataset.index, 10);
                    if (this._draggedIndex !== null && this._draggedIndex !== droppedOnIndex) {
                        this._dispatchEvent('stopListAction', { 
                            type: 'reorder', 
                            fromIndex: this._draggedIndex, 
                            toIndex: droppedOnIndex 
                        });
                    }
                }
            });
        }

        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, { detail, bubbles: true, cancelable: true });
            this.container.dispatchEvent(event);
        }
    }

    window.GradiantTools.StopListManager = StopListManager;
})();
