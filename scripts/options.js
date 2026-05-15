// Restores the previously saved URL when the page opens
document.addEventListener('DOMContentLoaded', () => {
    chrome.storage.sync.get(['scriptURL'], function(result) {
        if (result.scriptURL) {
            document.getElementById('scriptUrl').value = result.scriptURL;
        }
    });
});

// Saves the new URL to the browser's storage
document.getElementById('saveBtn').addEventListener('click', () => {
    const url = document.getElementById('scriptUrl').value.trim();
    
    chrome.storage.sync.set({ scriptURL: url }, function() {
        const status = document.getElementById('status');
        status.textContent = 'Settings saved successfully!';
        setTimeout(() => {
            status.textContent = '';
        }, 3000);
    });
});