let scrapedData = {
    agentName: "",
    channel: "",
    contactName: "",
    contactEmail: "",
    company: "",
    startTime: ""
};

// ==========================================
// 1. DATA SCRAPING FUNCTION
// ==========================================
async function extractFreshchatData() {
    const agentNode = document.querySelector('.assign-agent .ember-power-select-selected-item span');
    scrapedData.agentName = agentNode ? agentNode.innerText.trim() : "";

    const channelImg = document.querySelector('.convo-source-img img');
    if (channelImg) {
        scrapedData.channel = channelImg.src.includes('whatsapp') ? 'Whatsapp' : 'Chat';
    }

    const emailNode = document.querySelector('.email-field');
    scrapedData.contactEmail = "Not provided";
    if (emailNode) {
        for (let node of emailNode.childNodes) {
            if (node.nodeType === Node.TEXT_NODE && node.nodeValue.trim().length > 0) {
                scrapedData.contactEmail = node.nodeValue.trim();
                break;
            }
        }
    }

    // 4. Smart Start Time Extraction
    scrapedData.startTime = getConversationStartTime();

    await stealthFetchNames();
}

function getConversationStartTime() {
    // Gets all chat blocks rendered on the screen
    const messages = Array.from(document.querySelectorAll('.inbox-convo-chat'));
    let startIndex = 0;

    // 1. Reads bottom-up to find the last cycle cut (Resolved or Today/Hoje)
    for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        const isResolved = msg.querySelector('.message-status-text.resolved');
        const isDate = msg.querySelector('.message-status-text.date');
        
        if (isResolved || (isDate && (isDate.textContent.includes('Hoje') || isDate.textContent.includes('Today')))) {
            startIndex = i + 1; // The conversation started right after this marker
            break;
        }
    }

    // 2. From the marker forward, finds the first customer message
    for (let i = startIndex; i < messages.length; i++) {
        const msg = messages[i];
        const hasUserMessage = msg.querySelector('.user-messages');
        const isAgentMessage = msg.querySelector('.fc-agent-message');
        
        // Has message, BUT no agent tag (therefore, it's from the customer)
        if (hasUserMessage && !isAgentMessage) {
            const timeNode = msg.querySelector('.message-info .time');
            if (timeNode) {
                let timeStr = timeNode.textContent.trim(); // Ex: "2:38 PM"
                
                // 3. Regex to convert AM/PM format to 24h
                const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?/i);
                if (match) {
                    let hours = parseInt(match[1], 10);
                    const mins = match[2];
                    const period = match[3] ? match[3].toUpperCase() : null;
                    
                    if (period === "PM" && hours < 12) hours += 12;
                    if (period === "AM" && hours === 12) hours = 0;
                    
                    return `${hours.toString().padStart(2, '0')}:${mins}`;
                }
                return timeStr; 
            }
        }
    }
    return ""; 
}

function stealthFetchNames() {
    return new Promise((resolve) => {
        const fInput = document.querySelector('[data-test-firstname]');
        const lInput = document.querySelector('[data-test-lastname]');
        
        if (fInput && lInput) {
            scrapedData.contactName = fInput.value.trim();
            scrapedData.company = lInput.value.trim() === "" ? "Not provided" : lInput.value.trim();
            resolve();
            return;
        }

        const editBtn = document.querySelector('.edit-user-detail a');
        if (editBtn) {
            editBtn.click();
            setTimeout(() => {
                const fIn = document.querySelector('[data-test-firstname]');
                const lIn = document.querySelector('[data-test-lastname]');
                
                scrapedData.contactName = fIn ? fIn.value.trim() : "";
                
                let loc = lIn ? lIn.value.trim() : "";
                scrapedData.company = loc === "" ? "Not provided" : loc;
                
                const closeBtn = document.querySelector('.btn-icon-danger');
                if (closeBtn) closeBtn.click();
                
                resolve();
            }, 150); 
        } else {
            const nameNode = document.querySelector('.user-name-link');
            scrapedData.contactName = nameNode ? nameNode.innerText.trim() : "";
            scrapedData.company = "Not provided";
            resolve();
        }
    });
}

// ==========================================
// 2. UI INJECTION & DRAGGABLE
// ==========================================
function injectButton() {
    if (document.getElementById('easyTab-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'easyTab-btn';
    btn.innerText = 'Submit';
    btn.style.cssText = 'position: fixed; left: 20px; bottom: 20px; z-index: 9999; padding: 10px 20px; background-color: #00d2b4; color: white; border: none; border-radius: 5px; cursor: pointer; font-weight: bold; box-shadow: 0 2px 5px rgba(0,0,0,0.2);';
    
    dragElement(btn);

    btn.addEventListener('click', async (e) => {
        if (btn.getAttribute('data-dragging') === 'true') {
            btn.setAttribute('data-dragging', 'false');
            return;
        }

        const modal = document.getElementById('easyTab-modal');
        if (modal && modal.style.display === 'block') {
            closeModal();
            return;
        }

        const originalText = btn.innerText;
        btn.innerText = "Please wait..."; 
        
        await extractFreshchatData();
        
        btn.innerText = originalText;
        openModal();
    });

    document.body.appendChild(btn);
}

function dragElement(elmnt) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    elmnt.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e.preventDefault();
        elmnt.setAttribute('data-dragging', 'true');
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        
        let newTop = elmnt.offsetTop - pos2;
        let newLeft = elmnt.offsetLeft - pos1;
        
        const maxTop = window.innerHeight - elmnt.offsetHeight;
        const maxLeft = window.innerWidth - elmnt.offsetWidth;

        newTop = Math.max(0, Math.min(newTop, maxTop));
        newLeft = Math.max(0, Math.min(newLeft, maxLeft));

        elmnt.style.top = newTop + "px";
        elmnt.style.left = newLeft + "px";
        elmnt.style.bottom = 'auto'; 
        
        updateModalPosition(elmnt);
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
        setTimeout(() => elmnt.setAttribute('data-dragging', 'false'), 50);
    }
}

// ==========================================
// 3. MODAL LOGIC
// ==========================================
function updateModalPosition(btnEl) {
    const modal = document.getElementById('easyTab-modal');
    if (modal && modal.style.display === 'block') {
        const btnRect = btnEl.getBoundingClientRect();
        let modalLeft = btnRect.left;
        let modalBottom = window.innerHeight - btnRect.top + 10;
        
        if (modalLeft + 450 > window.innerWidth) {
            modalLeft = window.innerWidth - 470;
        }
        
        modal.style.left = modalLeft + 'px';
        modal.style.bottom = modalBottom + 'px';
        modal.style.top = 'auto';
    }
}

function openModal() {
    let modal = document.getElementById('easyTab-modal');
    if (!modal) {
        buildModalHTML();
        setupEventListeners();
        modal = document.getElementById('easyTab-modal');
    }
    
    const inputs = modal.querySelectorAll('input');
    inputs.forEach(input => input.classList.remove('easy-error'));
    
    modal.style.display = 'block';
    updateModalPosition(document.getElementById('easyTab-btn'));

    document.getElementById('inputAgent').value = scrapedData.agentName;
    document.getElementById('inputChannel').value = scrapedData.channel;
    document.getElementById('inputName').value = scrapedData.contactName;
    document.getElementById('inputCompany').value = scrapedData.company; 
    document.getElementById('inputEmail').value = scrapedData.contactEmail;
    
    const today = new Date();
    document.getElementById('inputDate').value = today.toLocaleDateString();
    
    const timeInput = document.getElementById('inputTime');
    timeInput.value = scrapedData.startTime; 
    timeInput.placeholder = "HH:MM";

    validateField(document.getElementById('inputAgent'), "agent");
    validateField(document.getElementById('inputName'), "name");

    const locField = document.getElementById('inputCompany');
    const locValue = scrapedData.company;
    locField.value = locValue !== "Not provided" ? locValue.toUpperCase() : locValue;
}

function closeModal() {
    const modal = document.getElementById('easyTab-modal');
    if (modal) {
        modal.style.display = 'none';
        
        document.getElementById('inputGroup').value = '';
        document.getElementById('inputReason').value = '';
        document.getElementById('inputReason').disabled = true;
        document.getElementById('reasonList').innerHTML = '';
        
        document.getElementById('inputCat').value = '';
        document.getElementById('catList').innerHTML = '';
        document.getElementById('catContainer').style.display = 'none';
        
        document.getElementById('inputSub1').value = '';
        document.getElementById('sub1List').innerHTML = '';
        document.getElementById('sub1Container').style.display = 'none';
        
        document.getElementById('inputSub2').value = '';
        document.getElementById('sub2List').innerHTML = '';
        document.getElementById('sub2Container').style.display = 'none';
        
        document.getElementById('inputObs').value = '';
        
        const inputs = modal.querySelectorAll('input');
        inputs.forEach(input => input.classList.remove('easy-error'));
    }
}

function buildModalHTML() {
    const modalHTML = `
        <div id="easyTab-modal" style="display:none; position:fixed; background:#fff; padding:20px; z-index:10000; box-shadow:0 0 15px rgba(0,0,0,0.2); width: 450px; border-radius: 8px; max-height: 85vh; overflow-y: auto;">
            <h2 style="margin-top:0; color:#333; font-size: 18px;">EasyTab Form</h2>
            
            <div style="display: flex; gap: 10px;">
                <div style="flex: 1;">
                    <label>Agent <span style="color:red">*</span></label>
                    <input type="text" id="inputAgent" autocomplete="off" required>
                </div>
                <div style="flex: 1;">
                    <label>Channel <span style="color:red">*</span></label>
                    <input type="text" id="inputChannel" autocomplete="off" required>
                </div>
            </div>

            <label style="margin-top: 10px;">Contact Name <span style="color:red">*</span></label>
            <input type="text" id="inputName" style="margin-bottom:10px;" autocomplete="off" required>
            
            <label>Email <span style="color:red">*</span></label>
            <input type="text" id="inputEmail" style="margin-bottom:10px;" autocomplete="off" required>

            <div style="display: flex; gap: 10px; margin-bottom: 10px;">
                <div style="flex: 1;">
                    <label>Date <span style="color:red">*</span></label>
                    <input type="text" id="inputDate" autocomplete="off" required>
                </div>
                <div style="flex: 1;">
                    <label>Start Time <span style="color:red">*</span></label>
                    <input type="text" id="inputTime" autocomplete="off" required>
                </div>
            </div>

            <hr style="margin: 15px 0;">

            <label>Company <span style="color:red">*</span></label>
            <input type="text" id="inputCompany" style="margin-bottom:10px; width:100%;" autocomplete="off" required>

            <label>Group</label>
            <input list="groupList" id="inputGroup" placeholder="Type to search..." style="margin-bottom:10px;" autocomplete="off">
            <datalist id="groupList"></datalist>

            <label>Reason</label>
            <input list="reasonList" id="inputReason" placeholder="Select a group first..." disabled style="margin-bottom:10px;" autocomplete="off">
            <datalist id="reasonList"></datalist>
            
            <div id="catContainer" style="display:none;">
                <label>Category</label>
                <input list="catList" id="inputCat" placeholder="Select..." style="margin-bottom:10px;" autocomplete="off">
                <datalist id="catList"></datalist>
            </div>

            <div id="sub1Container" style="display:none;">
                <label>Subcategory 1</label>
                <input list="sub1List" id="inputSub1" placeholder="Select..." style="margin-bottom:10px;" autocomplete="off">
                <datalist id="sub1List"></datalist>
            </div>

            <div id="sub2Container" style="display:none;">
                <label>Subcategory 2</label>
                <input list="sub2List" id="inputSub2" placeholder="Select..." style="margin-bottom:10px;" autocomplete="off">
                <datalist id="sub2List"></datalist>
            </div>

            <label>Notes</label>
            <textarea id="inputObs" rows="3" style="margin-bottom:10px;"></textarea>

            <div class="easy-btn-container">
                <button id="closeModalBtn" style="background:#f1f1f1; color:#555; border:1px solid #d1d1d1;">Cancel</button>
                <button id="submitBtn" style="background:#00d2b4; color:#fff;">Submit</button>
            </div>
        </div>
    `;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = modalHTML;
    document.body.appendChild(wrapper.firstElementChild);
}

// ==========================================
// 4. VALIDATIONS
// ==========================================
function validateField(input, type) {
    const val = input.value.trim();
    let isInvalid = false;

    if (val === "") {
        isInvalid = true;
    } else {
        if (type === "agent" && (val.toLowerCase() === "adicionar agente" || val.toLowerCase() === "add agent")) {
            isInvalid = true;
        }
        if (type === "name") {
            const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
            const repeatedChars = /(.)\1{3,}/; 
            if (!nameRegex.test(val) || repeatedChars.test(val)) {
                isInvalid = true;
            }
        }
        if (type === "time") {
            const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
            if (!timeRegex.test(val)) {
                isInvalid = true;
            }
        }
    }

    if (isInvalid) {
        input.classList.add('easy-error');
        if(document.getElementById('easyTab-modal').style.display === 'block') {
             input.focus();
        }
    } else {
        input.classList.remove('easy-error');
    }
    return !isInvalid;
}

function checkRequiredFields() {
    const requiredIds = ['inputAgent', 'inputChannel', 'inputName', 'inputEmail', 'inputDate', 'inputTime', 'inputCompany'];
    let allValid = true;

    for (let i = requiredIds.length - 1; i >= 0; i--) {
        const input = document.getElementById(requiredIds[i]);
        let isValid = true;
        
        if (requiredIds[i] === 'inputAgent') isValid = validateField(input, "agent");
        else if (requiredIds[i] === 'inputName') isValid = validateField(input, "name");
        else if (requiredIds[i] === 'inputTime') isValid = validateField(input, "time");
        else isValid = validateField(input, "generic");

        if (!isValid) allValid = false;
    }

    return allValid;
}

// ==========================================
// 5. EVENT LISTENERS & API POST
// ==========================================
function setupEventListeners() {
    const inputGroup = document.getElementById('inputGroup');
    const inputReason = document.getElementById('inputReason');
    const inputCat = document.getElementById('inputCat');
    const inputSub1 = document.getElementById('inputSub1');
    const inputSub2 = document.getElementById('inputSub2');
    const inputTime = document.getElementById('inputTime');
    const inputCompany = document.getElementById('inputCompany');
    
    const catContainer = document.getElementById('catContainer');
    const sub1Container = document.getElementById('sub1Container');
    const sub2Container = document.getElementById('sub2Container');
    const inputObs = document.getElementById('inputObs');

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
    document.getElementById('closeModalBtn').addEventListener('click', closeModal);

    document.getElementById('submitBtn').addEventListener('click', async () => {
        if (checkRequiredFields()) {
            const btn = document.getElementById('submitBtn');
            const originalText = btn.innerText;
            
            let rawTime = document.getElementById('inputTime').value.trim();
            let formattedTime = rawTime.length === 5 ? rawTime + ":00" : rawTime;
            
            btn.innerText = "Sending...";
            btn.disabled = true;

            const payload = {
                agent: document.getElementById('inputAgent').value.trim(),
                channel: document.getElementById('inputChannel').value.trim(),
                name: document.getElementById('inputName').value.trim(),
                email: document.getElementById('inputEmail').value.trim(),
                company: document.getElementById('inputCompany').value.trim(),
                group: document.getElementById('inputGroup').value.trim(),
                reason: document.getElementById('inputReason').value.trim(),
                category: document.getElementById('inputCat').value.trim(),
                sub1: document.getElementById('inputSub1').value.trim(),
                sub2: document.getElementById('inputSub2').value.trim(),
                date: document.getElementById('inputDate').value.trim(),
                time: formattedTime,
                obs: document.getElementById('inputObs').value.trim()
            };

            try {
                const storageData = await chrome.storage.sync.get(['scriptURL']);
                const scriptURL = storageData.scriptURL;

                if (!scriptURL) {
                    alert("Attention! The Google Sheets URL is not configured. Right-click the EasyTab icon and go to 'Options'.");
                    throw new Error('Script URL not configured');
                }

                // POST request to the dynamic Google Sheets URL
                const response = await fetch(scriptURL, {
                    method: 'POST',
                    body: JSON.stringify(payload),
                    headers: {
                        'Content-Type': 'text/plain;charset=utf-8',
                    }
                });

                if (response.ok) {
                    btn.innerText = "Sent!";
                    btn.style.backgroundColor = "#27ae60"; 

                    const activeSidebarItem = document.querySelector('.left-pane-convo-details a.active');
                    
                    if (activeSidebarItem) {
                        const convoBody = activeSidebarItem.querySelector('[data-ht-cnid]');
                        
                        if (convoBody) {
                            const cnid = convoBody.getAttribute('data-ht-cnid');
                            
                            const tabData = {
                                ts: new Date().getTime(),
                                closedOnce: false 
                            };
                            
                            localStorage.setItem(`easytab_cnid_${cnid}`, JSON.stringify(tabData));
                        }
                    }

                    setTimeout(() => {
                        closeModal();
                        btn.innerText = originalText;
                        btn.style.backgroundColor = "#00d2b4";
                        btn.disabled = false;
                        checkQueueForTabbed(); 
                    }, 1000);
                } else {
                    throw new Error('Server response error');
                }
            } catch (error) {
                console.error('Error sending data:', error);
                btn.innerText = "Error!";
                btn.style.backgroundColor = "#e74c3c";
                setTimeout(() => {
                    btn.innerText = originalText;
                    btn.style.backgroundColor = "#00d2b4";
                    btn.disabled = false;
                }, 2000);
            }
        } else {
            console.log("Validation error. Please fix the red fields.");
        }
    });

    document.getElementById('inputAgent').addEventListener('blur', function() { validateField(this, "agent"); });
    document.getElementById('inputName').addEventListener('blur', function() { validateField(this, "name"); });
    document.getElementById('inputTime').addEventListener('blur', function() { validateField(this, "time"); });
    ['inputChannel', 'inputEmail', 'inputDate', 'inputCompany'].forEach(id => {
        document.getElementById(id).addEventListener('blur', function() { validateField(this, "generic"); });
    });

    Object.keys(classificationData).forEach(group => {
        let option = document.createElement('option');
        option.value = group;
        document.getElementById('groupList').appendChild(option);
    });

    inputTime.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, ""); 
        if (v.length > 4) v = v.slice(0, 4); 
        
        if (v.length > 2) {
            v = v.replace(/(\d{2})(\d+)/, "$1:$2");
        }
        e.target.value = v;
    });

    inputCompany.addEventListener('input', (e) => {
        if (e.target.value !== "Not provided") {
            e.target.value = e.target.value.toUpperCase();
        }
    });

    inputGroup.addEventListener('input', (e) => {
        const selectedGroup = e.target.value;
        inputReason.value = ""; inputCat.value = ""; inputSub1.value = ""; inputSub2.value = "";
        document.getElementById('reasonList').innerHTML = "";
        catContainer.style.display = 'none'; sub1Container.style.display = 'none'; sub2Container.style.display = 'none';
        
        if (classificationData[selectedGroup]) {
            inputReason.disabled = false;
            inputReason.placeholder = "Type to search...";

            const reasons = classificationData[selectedGroup].reasons;
            Object.keys(reasons).forEach(reason => {
                let option = document.createElement('option');
                option.value = reason;
                document.getElementById('reasonList').appendChild(option);
            });
        } else {
            inputReason.disabled = true;
        }
    });

    inputReason.addEventListener('input', (e) => {
        const group = inputGroup.value;
        const reason = e.target.value;
        inputCat.value = ""; inputSub1.value = ""; inputSub2.value = "";
        document.getElementById('catList').innerHTML = "";
        sub1Container.style.display = 'none'; sub2Container.style.display = 'none';

        if (classificationData[group] && classificationData[group].reasons[reason]) {
            const categories = classificationData[group].reasons[reason].categories;
            if (categories && Object.keys(categories).length > 0) {
                catContainer.style.display = 'block';
                Object.keys(categories).forEach(cat => {
                    let option = document.createElement('option');
                    option.value = cat;
                    document.getElementById('catList').appendChild(option);
                });
            } else {
                catContainer.style.display = 'none';
            }
        }
    });

    inputCat.addEventListener('input', (e) => {
        const group = inputGroup.value;
        const reason = inputReason.value;
        const cat = e.target.value;
        inputSub1.value = ""; inputSub2.value = "";
        document.getElementById('sub1List').innerHTML = "";
        sub2Container.style.display = 'none';

        if (classificationData[group] && classificationData[group].reasons[reason] && classificationData[group].reasons[reason].categories[cat]) {
            const sub1Data = classificationData[group].reasons[reason].categories[cat].sub1;
            if (sub1Data) {
                sub1Container.style.display = 'block';
                const keysSub1 = Array.isArray(sub1Data) ? sub1Data : Object.keys(sub1Data);
                keysSub1.forEach(sub => {
                    let option = document.createElement('option');
                    option.value = sub;
                    document.getElementById('sub1List').appendChild(option);
                });
            } else {
                sub1Container.style.display = 'none';
            }
        }
    });

    inputSub1.addEventListener('input', (e) => {
        const group = inputGroup.value;
        const reason = inputReason.value;
        const cat = inputCat.value;
        const sub1 = e.target.value;
        inputSub2.value = "";
        document.getElementById('sub2List').innerHTML = "";

        if (classificationData[group]) {
            const sub1Data = classificationData[group].reasons[reason].categories[cat].sub1;
            if (sub1Data && !Array.isArray(sub1Data) && sub1Data[sub1] && sub1Data[sub1].sub2) {
                sub2Container.style.display = 'block';
                sub1Data[sub1].sub2.forEach(sub2Item => {
                    let option = document.createElement('option');
                    option.value = sub2Item;
                    document.getElementById('sub2List').appendChild(option);
                });
            } else {
                sub2Container.style.display = 'none';
            }
        }
    });
}

// ==========================================
// 6. GLOBAL EVENT INTERCEPTOR (SNIPER 2.0)
// ==========================================
function initEasyTabHelpers() {
    if (window.easyTabHelpersInitialized) return;
    window.easyTabHelpersInitialized = true;

    function markActiveChatAsClosed() {
        // Reads ID directly from the browser URL to avoid sidebar reading issues
        const urlMatches = window.location.href.match(/\/conversation\/(\d+)/);
        const activeCnid = urlMatches ? urlMatches[1] : null;

        if (activeCnid) {
            let savedDataStr = localStorage.getItem(`easytab_cnid_${activeCnid}`);
            if (savedDataStr) {
                try {
                    let savedData = JSON.parse(savedDataStr);
                    savedData.closedOnce = true; // Stamps that the cycle has ended
                    localStorage.setItem(`easytab_cnid_${activeCnid}`, JSON.stringify(savedData));
                } catch(err) {}
            }
        }
    }

    document.body.addEventListener('mousedown', (e) => {
        // Attempts to capture by the official button or any button containing "Resolve" / "Resolver"
        const target = e.target.closest('.split-button-resolve, button, .ember-power-select-option');
        if (!target) return;

        if (target.classList.contains('split-button-resolve')) {
            markActiveChatAsClosed();
            return;
        }

        const text = (target.innerText || target.textContent).trim().toLowerCase();
        if (text.includes('resolver') || text.includes('resolve')) {
            if(text.length < 20) markActiveChatAsClosed(); 
        }
    }, true); 

    // Monitors keyboard shortcut (Ctrl + Alt + E)
    document.body.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.altKey && (e.key === 'e' || e.key === 'E')) {
            markActiveChatAsClosed();
        }
    }, true);
}

// ==========================================
// 7. QUEUE AND RIGHT PANEL MONITOR
// ==========================================
function checkQueueForTabbed() {
    const now = new Date().getTime();
    const EXPIRATION_TIME = 12 * 60 * 60 * 1000; 

    const urlMatches = window.location.href.match(/\/conversation\/(\d+)/);
    const activeCnid = urlMatches ? urlMatches[1] : null;
    const resolveBtnVisible = !!document.querySelector('.split-button-resolve');

    // --- PART A: LEFT SIDEBAR ---
    const sidebarItems = document.querySelectorAll('.card-container');
    sidebarItems.forEach(item => {
        const convoBody = item.querySelector('[data-ht-cnid]');
        const custNameWrapper = item.querySelector('.cust-name'); 
        const statusNode = item.querySelector('[data-test-conversation-title]'); 
        
        if (convoBody && custNameWrapper) {
            const cnid = convoBody.getAttribute('data-ht-cnid');
            const savedDataStr = localStorage.getItem(`easytab_cnid_${cnid}`);
            const existingTag = item.querySelector('.easytab-badge-left');

            if (savedDataStr) {
                try {
                    let savedData = JSON.parse(savedDataStr);

                    // SELF-HEALING: Erases old memory versions
                    if (typeof savedData !== 'object' || savedData === null || !savedData.ts) {
                        localStorage.removeItem(`easytab_cnid_${cnid}`);
                        if (existingTag) existingTag.remove();
                        return;
                    }

                    if (now - savedData.ts > EXPIRATION_TIME) {
                        localStorage.removeItem(`easytab_cnid_${cnid}`);
                        if (existingTag) existingTag.remove();
                        return; 
                    }

                    let isReopened = false;
                    if (statusNode) {
                        const currentStatus = statusNode.textContent.trim().toLowerCase();
                        if ((currentStatus === 'aberto' || currentStatus === 'open' || currentStatus === 'reaberto' || currentStatus === 'reopened') && savedData.closedOnce) {
                            isReopened = true;
                        }
                    } else if (cnid === activeCnid && resolveBtnVisible && savedData.closedOnce) {
                        isReopened = true;
                    }

                    if (isReopened) {
                        localStorage.removeItem(`easytab_cnid_${cnid}`);
                        if (existingTag) existingTag.remove();
                        return; 
                    }

                    if (!existingTag) {
                        const badge = document.createElement('span');
                        badge.className = 'easytab-badge-left';
                        badge.textContent = '✓ Logged';
                        badge.style.cssText = 'background-color: #27ae60; color: white; font-size: 10px; font-weight: bold; padding: 2px 5px; border-radius: 4px; margin-left: 8px; display: inline-block; vertical-align: middle; white-space: nowrap;';
                        custNameWrapper.appendChild(badge);
                    }

                } catch(e) {
                    localStorage.removeItem(`easytab_cnid_${cnid}`);
                }
            } 
            else {
                if (existingTag) existingTag.remove();
            }
        }
    });

    // --- PART B: RIGHT PANEL ---
    if (activeCnid) {
        const freshDataStr = localStorage.getItem(`easytab_cnid_${activeCnid}`);
        const rightPanelUserInfo = document.querySelector('#data-contact-info .user-info');

        if (rightPanelUserInfo) {
            let existingDetail = document.getElementById('easytab-detail-badge');

            if (freshDataStr) {
                try {
                    let freshData = JSON.parse(freshDataStr);
                    
                    if (typeof freshData !== 'object' || freshData === null || !freshData.ts) {
                        if (existingDetail) existingDetail.remove();
                        return;
                    }
                    
                    const d = new Date(freshData.ts);
                    const dataFormatada = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
                    const horaFormatada = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

                    if (!existingDetail) {
                        existingDetail = document.createElement('div');
                        existingDetail.id = 'easytab-detail-badge';
                        existingDetail.style.cssText = 'margin-top: 10px; padding: 6px 10px; background-color: #f0fdf4; border-left: 3px solid #27ae60; border-radius: 4px; display: block; width: 100%; box-sizing: border-box;';
                        rightPanelUserInfo.appendChild(existingDetail);
                    }

                    existingDetail.innerHTML = `
                        <span style="color: #27ae60; font-weight: bold; font-size: 11px;">✓ Logged</span><br>
                        <span style="font-size: 10px; color: #777; font-style: italic;">Last logged: ${dataFormatada} at ${horaFormatada}</span>
                    `;
                } catch(e) {}
            } else {
                if (existingDetail) existingDetail.remove();
            }
        }
    } else {
        let existingDetail = document.getElementById('easytab-detail-badge');
        if (existingDetail) existingDetail.remove();
    }
}

// Initializes interceptors and Radar
setTimeout(() => {
    initEasyTabHelpers();
    injectButton();
    setInterval(checkQueueForTabbed, 2000); 
}, 3000);