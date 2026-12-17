/* ===== script.js - Messagerie / Rappels PWA ===== */

(function () {
    'use strict';

    // ===== Constantes =====
    const STORAGE_KEY = 'reminders_pwa';

    // ===== État global =====
    let reminders = [];
    let checkInterval = null;

    // ===== DOM Elements =====
    const messageInput = document.getElementById('message-input');
    const dateInput = document.getElementById('date-input');
    const timeInput = document.getElementById('time-input');
    const btnProgram = document.getElementById('btn-program');
    const remindersList = document.getElementById('reminders-list');
    const reminderModal = document.getElementById('reminder-modal');
    const modalMessage = document.getElementById('modal-message');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const errorModal = document.getElementById('error-modal');
    const errorMessage = document.getElementById('error-message');
    const btnCloseError = document.getElementById('btn-close-error');
    const btnExportJson = document.getElementById('btn-export-json');
    const btnImportJson = document.getElementById('btn-import-json');
    const fileImport = document.getElementById('file-import');

    // ===== Sauvegarde / Chargement localStorage =====
    function saveToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
        } catch (e) {
            console.error('Erreur sauvegarde localStorage:', e);
        }
    }

    function loadFromStorage() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            if (data) {
                reminders = JSON.parse(data);
            } else {
                reminders = [];
            }
        } catch (e) {
            console.error('Erreur chargement localStorage:', e);
            reminders = [];
        }
    }

    // Alias pour compatibilité avec les tests qui attendent loadData/saveData
    function loadData() {
        loadFromStorage();
    }

    function saveData() {
        saveToStorage();
    }

    // ===== Formatage de date =====
    function formatDate(dateStr) {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return day + '/' + month + '/' + year + ' à ' + hours + ':' + minutes;
    }

    // ===== Affichage de la liste des rappels =====
    function renderReminders() {
        remindersList.innerHTML = '';

        if (reminders.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.className = 'empty-message';
            emptyMsg.textContent = 'Aucun rappel programmé.';
            remindersList.appendChild(emptyMsg);
            return;
        }

        // Trier par date/heure croissante
        const sorted = [...reminders].sort(function (a, b) {
            return new Date(a.datetime).getTime() - new Date(b.datetime).getTime();
        });

        sorted.forEach(function (reminder) {
            const item = document.createElement('div');
            item.className = 'reminder-item';
            item.setAttribute('data-id', reminder.id);

            const info = document.createElement('div');
            info.className = 'reminder-info';

            const dtLabel = document.createElement('div');
            dtLabel.className = 'reminder-datetime';
            dtLabel.textContent = formatDate(reminder.datetime);

            const msgLabel = document.createElement('div');
            msgLabel.className = 'reminder-message';
            msgLabel.textContent = reminder.message;

            info.appendChild(dtLabel);
            info.appendChild(msgLabel);

            const btnDelete = document.createElement('button');
            btnDelete.className = 'btn-delete';
            btnDelete.textContent = 'Supprimer';
            btnDelete.setAttribute('data-id', reminder.id);
            btnDelete.addEventListener('click', function () {
                deleteReminder(reminder.id);
            });

            item.appendChild(info);
            item.appendChild(btnDelete);
            remindersList.appendChild(item);
        });
    }

    // ===== Suppression d'un rappel =====
    function deleteReminder(id) {
        reminders = reminders.filter(function (r) { return r.id !== id; });
        saveToStorage();
        renderReminders();
    }

    // ===== Affichage de la modale d'erreur =====
    function showError(msg) {
        errorMessage.textContent = msg;
        errorModal.classList.remove('hidden');
    }

    // ===== Programmation d'un rappel =====
    function scheduleReminder() {
        const message = messageInput.value.trim();
        const dateVal = dateInput.value;
        const timeVal = timeInput.value;

        // Validation
        if (!message) {
            showError('Veuillez entrer un message.');
            return;
        }

        if (!dateVal || !timeVal) {
            showError('Veuillez choisir une date et une heure.');
            return;
        }

        const targetDate = new Date(dateVal + 'T' + timeVal);
        const now = new Date();

        if (targetDate <= now) {
            showError('La date/heure choisie est déjà passée.');
            return;
        }

        // Créer le rappel
        const reminder = {
            id: generateId(),
            message: message,
            datetime: targetDate.toISOString()
        };

        reminders.push(reminder);
        saveToStorage();
        renderReminders();

        // Confirmation
        const formatted = formatDate(targetDate.toISOString());
        alert('Rappel programmé le ' + formatted);

        // Vider les champs
        messageInput.value = '';
        dateInput.value = '';
        timeInput.value = '';

        // Demander la permission de notification
        requestNotificationPermission();
    }

    // ===== Génération d'ID unique =====
    function generateId() {
        return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    // ===== Affichage du rappel programmé =====
    function showReminderModal(message) {
        modalMessage.textContent = message;
        reminderModal.classList.remove('hidden');
    }

    function hideReminderModal() {
        reminderModal.classList.add('hidden');
    }

    // ===== Notification navigateur =====
    function requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    function sendNotification(title, body) {
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                new Notification(title, { body: body, icon: 'icon-192.png' });
            } catch (e) {
                console.error('Erreur notification:', e);
            }
        }
    }

    // ===== Vérification des rappels =====
    function checkReminders() {
        const now = new Date();
        const toRemove = [];

        reminders.forEach(function (reminder) {
            const reminderDate = new Date(reminder.datetime);
            if (reminderDate <= now) {
                // Afficher la modale
                showReminderModal(reminder.message);
                // Envoyer notification
                sendNotification('📩 Rappel', reminder.message);
                toRemove.push(reminder.id);
            }
        });

        // Supprimer les rappels affichés
        if (toRemove.length > 0) {
            reminders = reminders.filter(function (r) { return toRemove.indexOf(r.id) === -1; });
            saveToStorage();
            renderReminders();
        }
    }

    // ===== Export JSON =====
    function exportJSON() {
        const dataStr = JSON.stringify(reminders, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'rappels_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ===== Import JSON =====
    function importJSON(file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                const imported = JSON.parse(e.target.result);
                if (Array.isArray(imported)) {
                    // Fusionner avec les rappels existants
                    reminders = [...reminders, ...imported];
                    saveToStorage();
                    renderReminders();
                } else {
                    showError('Format de fichier invalide.');
                }
            } catch (err) {
                showError('Erreur lors de la lecture du fichier JSON.');
            }
        };
        reader.readAsText(file);
    }

    // ===== Enregistrement du Service Worker =====
    function registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', function () {
                navigator.serviceWorker.register('service-worker.js')
                    .then(function (registration) {
                        console.log('SW enregistré:', registration.scope);
                    })
                    .catch(function (error) {
                        console.error('Erreur SW:', error);
                    });
            });
        }
    }

    // ===== Installation PWA =====
    let deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;
    });

    // ===== Initialisation =====
    function init() {
        loadFromStorage();

        // Vérifier les rappels en retard au chargement (après 1 seconde)
        setTimeout(function () {
            checkReminders();
        }, 1000);

        // Vérification périodique des rappels (toutes les 10 secondes)
        checkInterval = setInterval(checkReminders, 10000);

        renderReminders();

        // Événements
        btnProgram.addEventListener('click', scheduleReminder);
        btnCloseModal.addEventListener('click', hideReminderModal);
        btnCloseError.addEventListener('click', function () {
            errorModal.classList.add('hidden');
        });

        btnExportJson.addEventListener('click', exportJSON);
        btnImportJson.addEventListener('click', function () {
            fileImport.click();
        });
        fileImport.addEventListener('change', function (e) {
            if (e.target.files.length > 0) {
                importJSON(e.target.files[0]);
                e.target.value = ''; // Reset pour permettre réimport
            }
        });

        // Fermer modale en cliquant à l'extérieur
        reminderModal.addEventListener('click', function (e) {
            if (e.target === reminderModal) {
                hideReminderModal();
            }
        });
        errorModal.addEventListener('click', function (e) {
            if (e.target === errorModal) {
                errorModal.classList.add('hidden');
            }
        });

        // Enregistrer le service worker
        registerServiceWorker();

        // Demander permission notification
        requestNotificationPermission();
    }

    // ===== Démarrage =====
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ===== Export des fonctions pour les tests =====
    window.loadData = loadData;
    window.saveData = saveData;
    window.loadFromStorage = loadFromStorage;
    window.saveToStorage = saveToStorage;
    window.getReminders = function () { return reminders; };
    window.setReminders = function (r) { reminders = r; saveToStorage(); renderReminders(); };
    window.deleteReminder = deleteReminder;
    window.scheduleReminder = scheduleReminder;
    window.formatDate = formatDate;
    window.checkReminders = checkReminders;

})();
