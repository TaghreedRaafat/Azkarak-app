/* ==========================================================================
   تخزين واسترجاع البيانات (Local Storage Manager)
   ========================================================================== */

// المفتاح المستخدم للتخزين
const STORAGE_KEY = "prayer_tracker_data";

// استرجاع كافة البيانات المخزنة
function getAllData() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
}

// الحصول على تاريخ اليوم بتنسيق (YYYY-MM-DD)
function getTodayDateString() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// استرجاع بيانات اليوم الحالي فقط
function getTodayData() {
    const allData = getAllData();
    const today = getTodayDateString();
    return allData[today] || null;
}

// حفظ بيانات اليوم الحالي
function saveTodayData(dayData) {
    const allData = getAllData();
    const today = getTodayDateString();
    allData[today] = dayData;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
}

// حساب نسبة إنجاز اليوم بناءً على العناصر المكتملة
function calculateTodayProgress() {
    const todayData = getTodayData();
    if (!todayData) return 0;

    let totalTasks = 0;
    let completedTasks = 0;

    // حساب صلوات اليوم والمهام التابعة لها
    if (todayData.prayers) {
        Object.values(todayData.prayers).forEach(prayer => {
            if (prayer.tasks) {
                Object.values(prayer.tasks).forEach(isDone => {
                    totalTasks++;
                    if (isDone) completedTasks++;
                });
            }
        });
    }

    // حساب الورد والقرآن والأذكار إن وجدت
    if (todayData.wird) {
        Object.values(todayData.wird).forEach(isDone => {
            totalTasks++;
            if (isDone) completedTasks++;
        });
    }

    if (totalTasks === 0) return 0;
    return Math.round((completedTasks / totalTasks) * 100);
}