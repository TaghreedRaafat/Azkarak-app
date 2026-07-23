/* ==========================================================================
   Prayer Tracker - Main Dashboard Script (js/app.js)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    updateDashboard();
});

function formatDateToYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// دالة حساب نسبة اليوم الموحدة لمنع فرق الـ 1%
function calculateDayScoreFromData(saved) {
    if (!saved) return 0;

    let totalGlobalPoints = 0;
    let earnedGlobalPoints = 0;

    if (saved.prayers) {
        Object.keys(saved.prayers).forEach(pName => {
            const pData = saved.prayers[pName];
            if (pData.tasks) {
                Object.keys(pData.tasks).forEach(taskKey => {
                    totalGlobalPoints++;
                    if (pData.tasks[taskKey]) earnedGlobalPoints++;
                });
            }
            if (pData.counters && Array.isArray(pData.counters)) {
                pData.counters.forEach(val => {
                    totalGlobalPoints++;
                    earnedGlobalPoints += Math.min((val || 0) / 100, 1);
                });
            }
        });
    }

    if (saved.nawafil) {
        Object.keys(saved.nawafil).forEach(key => {
            totalGlobalPoints++;
            if (saved.nawafil[key]) earnedGlobalPoints++;
        });
    }

    if (saved.wird) {
        if (saved.wird.morning !== undefined) { totalGlobalPoints++; if (saved.wird.morning) earnedGlobalPoints++; }
        if (saved.wird.evening !== undefined) { totalGlobalPoints++; if (saved.wird.evening) earnedGlobalPoints++; }
        if (saved.wird.ayatKursi !== undefined) { totalGlobalPoints++; if (saved.wird.ayatKursi) earnedGlobalPoints++; }
        if (saved.wird.surahMulk !== undefined) { totalGlobalPoints++; if (saved.wird.surahMulk) earnedGlobalPoints++; }

        const targetPages = Math.max(parseInt(saved.wird.targetPages) || 1, 1);
        const readPagesCount = parseInt(saved.wird.readPagesCount) || 0;
        
        totalGlobalPoints++;
        earnedGlobalPoints += Math.min(readPagesCount / targetPages, 1);
    }

    if (totalGlobalPoints === 0) return 0;
    const finalScore = (earnedGlobalPoints / totalGlobalPoints) * 100;
    return Math.round(Number(finalScore.toFixed(4)));
}

function calculateDayScore(dateStr) {
    const rawData = localStorage.getItem(`prayerTracker_data_${dateStr}`);
    if (!rawData) return 0;

    try {
        const saved = JSON.parse(rawData);
        return calculateDayScoreFromData(saved);
    } catch (e) {
        return 0;
    }
}

function updateDashboard() {
    const today = new Date();
    const todayStr = formatDateToYYYYMMDD(today);

    // عرض التاريخ بالعربي
    const currentDateText = document.getElementById("currentDateText");
    if (currentDateText) {
        currentDateText.textContent = today.toLocaleDateString('ar-EG', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // حساب نسبة اليوم الحالي
    const todayScore = calculateDayScore(todayStr);
    const todayScoreBadge = document.getElementById("todayScoreBadge");
    const todayProgressBar = document.getElementById("todayProgressBar");

    if (todayScoreBadge) todayScoreBadge.textContent = `${todayScore}%`;
    if (todayProgressBar) todayProgressBar.style.width = `${todayScore}%`;

    // حساب معدل آخر 7 أيام
    let weekTotal = 0;
    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(today.getDate() - i);
        weekTotal += calculateDayScore(formatDateToYYYYMMDD(d));
    }
    const weeklyAvg = Math.round(weekTotal / 7);
    const weeklyAvgText = document.getElementById("weeklyAvgText");
    if (weeklyAvgText) weeklyAvgText.textContent = `${weeklyAvg}%`;

    // حساب معدل الشهر الحالي
    const totalDaysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    let monthTotal = 0;
    for (let i = 1; i <= totalDaysInMonth; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), i, 12, 0, 0);
        monthTotal += calculateDayScore(formatDateToYYYYMMDD(d));
    }
    const monthlyAvg = Math.round(monthTotal / totalDaysInMonth);
    const monthlyAvgText = document.getElementById("monthlyAvgText");
    if (monthlyAvgText) monthlyAvgText.textContent = `${monthlyAvg}%`;
}