// 注册Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
            .then(registration => {
                console.log('Service Worker 注册成功:', registration.scope);
            })
            .catch(error => {
                console.log('Service Worker 注册失败:', error);
            });
    });
}

// PWA安装事件处理
let deferredPrompt;
const addBtn = document.createElement('button');
addBtn.style.display = 'none';
addBtn.className = 'install-button';
addBtn.textContent = '安装应用到桌面';

window.addEventListener('beforeinstallprompt', (e) => {
    // 阻止Chrome 67及更早版本自动显示安装提示
    e.preventDefault();
    // 存储事件以便稍后触发
    deferredPrompt = e;
    // 显示安装按钮
    addBtn.style.display = 'block';
    
    // 添加按钮到页面
    document.querySelector('.app-header').appendChild(addBtn);
});

// 添加安装按钮点击事件
addBtn.addEventListener('click', () => {
    // 隐藏安装按钮
    addBtn.style.display = 'none';
    // 显示安装提示
    deferredPrompt.prompt();
    // 等待用户响应提示
    deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
            console.log('用户接受安装');
            // 创建一个通知
            const notification = document.createElement('div');
            notification.className = 'notification success';
            notification.textContent = '应用安装成功！';
            notificationsContainer.appendChild(notification);
            
            // 3秒后自动关闭通知
            setTimeout(() => {
                notification.remove();
            }, 3000);
        } else {
            console.log('用户拒绝安装');
        }
        // 清除deferredPrompt变量
        deferredPrompt = null;
    });
});

// 检测应用是否已安装
window.addEventListener('appinstalled', (evt) => {
    console.log('应用已安装');
});

document.addEventListener('DOMContentLoaded', () => {
    // 获取DOM元素
    const foodNameInput = document.getElementById('food-name');
    const expiryDateInput = document.getElementById('expiry-date');
    const reminderDaysInput = document.getElementById('reminder-days');
    const addFoodBtn = document.getElementById('add-food-btn');
    const foodList = document.getElementById('food-list');
    const expiringCount = document.getElementById('expiring-count');
    const notificationsContainer = document.getElementById('notifications');
    const allBtn = document.getElementById('all-btn');
    const expiringBtn = document.getElementById('expiring-btn');
    const expiredBtn = document.getElementById('expired-btn');
    
    // 设置默认日期为今天
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    expiryDateInput.value = formattedDate;
    
    // 应用状态
    let foods = [];
    let currentFilter = 'all';
    
    // 初始化应用
    initApp();
    
    // 初始化应用
    function initApp() {
        // 从本地存储加载数据
        loadFoodsFromStorage();
        
        // 渲染食品列表
        renderFoodList();
        
        // 检查并显示过期提醒
        checkExpiringFoods();
        
        // 设置定时检查（每天检查一次）
        setDailyCheck();
    }
    
    // 从本地存储加载食品数据
    function loadFoodsFromStorage() {
        const storedFoods = localStorage.getItem('foods');
        if (storedFoods) {
            foods = JSON.parse(storedFoods);
            // 确保日期格式正确
            foods.forEach(food => {
                food.expiryDate = new Date(food.expiryDate);
            });
        }
    }
    
    // 保存食品数据到本地存储
    function saveFoodsToStorage() {
        localStorage.setItem('foods', JSON.stringify(foods));
    }
    
    // 添加新食品
    function addFood(name, expiryDate, reminderDays) {
        const newFood = {
            id: Date.now().toString(),
            name: name,
            expiryDate: new Date(expiryDate),
            addedDate: new Date(),
            reminderDays: reminderDays // 添加提醒天数字段
        };
        
        foods.push(newFood);
        saveFoodsToStorage();
        renderFoodList();
        checkExpiringFoods();
        
        // 清空输入框
        foodNameInput.value = '';
        expiryDateInput.value = formattedDate;
        // 不清空提醒天数，保持用户的偏好
        foodNameInput.focus();
    }
    
    // 删除食品
    function deleteFood(id) {
        foods = foods.filter(food => food.id !== id);
        saveFoodsToStorage();
        renderFoodList();
        checkExpiringFoods();
    }
    
    // 渲染食品列表
    function renderFoodList() {
        // 清空列表
        foodList.innerHTML = '';
        
        // 过滤食品
        let filteredFoods = foods;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (currentFilter === 'expiring') {
            // 即将过期（根据各自的提醒天数）但未过期的食品
            filteredFoods = foods.filter(food => {
                const expiryDate = new Date(food.expiryDate);
                expiryDate.setHours(0, 0, 0, 0);
                
                // 使用食品自己的提醒天数
                const reminderDays = food.reminderDays || 5; // 如果没有设置，默认为5天
                const expiringDate = new Date(today);
                expiringDate.setDate(today.getDate() + reminderDays);
                
                return expiryDate > today && expiryDate <= expiringDate;
            });
        } else if (currentFilter === 'expired') {
            // 已过期的食品
            filteredFoods = foods.filter(food => {
                const expiryDate = new Date(food.expiryDate);
                expiryDate.setHours(0, 0, 0, 0);
                return expiryDate <= today;
            });
        }
        
        // 按过期日期排序
        filteredFoods.sort((a, b) => a.expiryDate - b.expiryDate);
        
        // 如果没有食品，显示提示信息
        if (filteredFoods.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-message';
            emptyMessage.textContent = '没有食品记录';
            foodList.appendChild(emptyMessage);
            return;
        }
        
        // 渲染每个食品项
        filteredFoods.forEach(food => {
            const foodItem = document.createElement('div');
            foodItem.className = 'food-item';
            
            const foodInfo = document.createElement('div');
            foodInfo.className = 'food-info';
            
            const foodName = document.createElement('div');
            foodName.className = 'food-name';
            foodName.textContent = food.name;
            
            const expiryDateElem = document.createElement('div');
            expiryDateElem.className = 'expiry-date';
            expiryDateElem.textContent = `过期日期: ${formatDate(food.expiryDate)}`;
            
            foodInfo.appendChild(foodName);
            foodInfo.appendChild(expiryDateElem);
            
            const foodStatus = document.createElement('div');
            foodStatus.className = 'food-status';
            
            // 计算状态，传入食品的提醒天数
            const status = getFoodStatus(food.expiryDate, food.reminderDays);
            foodStatus.textContent = status.text;
            foodStatus.classList.add(status.class);
            
            // 显示提醒天数信息
            const reminderInfo = document.createElement('div');
            reminderInfo.className = 'reminder-info';
            reminderInfo.textContent = `提醒设置: 过期前${food.reminderDays || 5}天`;
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = '删除';
            deleteBtn.addEventListener('click', () => deleteFood(food.id));
            
            foodInfo.appendChild(reminderInfo);
            
            foodItem.appendChild(foodInfo);
            foodItem.appendChild(foodStatus);
            foodItem.appendChild(deleteBtn);
            
            foodList.appendChild(foodItem);
        });
    }
    
    // 获取食品状态
    function getFoodStatus(expiryDate, reminderDays) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const expiry = new Date(expiryDate);
        expiry.setHours(0, 0, 0, 0);
        
        const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
        
        // 使用传入的提醒天数，如果没有则默认为5天
        const reminderDay = reminderDays || 5;
        
        if (daysUntilExpiry < 0) {
            return { text: '已过期', class: 'status-expired' };
        } else if (daysUntilExpiry <= reminderDay) {
            return { text: `${daysUntilExpiry}天后过期`, class: 'status-expiring' };
        } else {
            return { text: '正常', class: 'status-ok' };
        }
    }
    
    // 检查即将过期的食品
    function checkExpiringFoods() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // 找出即将过期的食品，根据各自的提醒天数
        const expiringFoods = foods.filter(food => {
            const expiryDate = new Date(food.expiryDate);
            expiryDate.setHours(0, 0, 0, 0);
            
            // 使用食品自己的提醒天数
            const reminderDays = food.reminderDays || 5; // 如果没有设置，默认为5天
            const expiringDate = new Date(today);
            expiringDate.setDate(today.getDate() + reminderDays);
            
            return expiryDate > today && expiryDate <= expiringDate;
        });
        
        // 更新即将过期的食品数量
        expiringCount.textContent = expiringFoods.length;
        
        // 清空通知区域
        notificationsContainer.innerHTML = '';
        
        // 为每个即将过期的食品创建通知
        expiringFoods.forEach(food => {
            const daysUntilExpiry = Math.ceil((new Date(food.expiryDate) - today) / (1000 * 60 * 60 * 24));
            createNotification(food.name, daysUntilExpiry);
        });
    }
    
    // 创建通知
    function createNotification(foodName, daysUntilExpiry) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        
        const message = document.createElement('div');
        message.textContent = `${foodName} 将在 ${daysUntilExpiry} 天后过期`;
        
        const closeBtn = document.createElement('button');
        closeBtn.className = 'notification-close';
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => notification.remove());
        
        notification.appendChild(message);
        notification.appendChild(closeBtn);
        
        notificationsContainer.appendChild(notification);
        
        // 5秒后自动关闭通知
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 500);
        }, 5000);
    }
    
    // 设置每日检查
    function setDailyCheck() {
        // 获取明天的日期
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        // 计算到明天的毫秒数
        const msUntilTomorrow = tomorrow - new Date();
        
        // 设置定时器，在明天0点检查
        setTimeout(() => {
            checkExpiringFoods();
            // 然后每24小时检查一次
            setInterval(checkExpiringFoods, 24 * 60 * 60 * 1000);
        }, msUntilTomorrow);
    }
    
    // 格式化日期
    function formatDate(date) {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    
    // 事件监听
    addFoodBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const name = foodNameInput.value.trim();
        const expiryDate = expiryDateInput.value;
        const reminderDays = parseInt(reminderDaysInput.value, 10);
        
        if (name && expiryDate) {
            if (reminderDays >= 1 && reminderDays <= 30) {
                addFood(name, expiryDate, reminderDays);
            } else {
                alert('提醒天数必须在1-30天之间');
            }
        } else {
            alert('请输入食品名称和保质期日期');
        }
    });
    
    // 过滤按钮事件
    allBtn.addEventListener('click', () => {
        currentFilter = 'all';
        updateFilterButtons();
        renderFoodList();
    });
    
    expiringBtn.addEventListener('click', () => {
        currentFilter = 'expiring';
        updateFilterButtons();
        renderFoodList();
    });
    
    expiredBtn.addEventListener('click', () => {
        currentFilter = 'expired';
        updateFilterButtons();
        renderFoodList();
    });
    
    // 更新过滤按钮状态
    function updateFilterButtons() {
        allBtn.classList.toggle('active', currentFilter === 'all');
        expiringBtn.classList.toggle('active', currentFilter === 'expiring');
        expiredBtn.classList.toggle('active', currentFilter === 'expired');
    }
});