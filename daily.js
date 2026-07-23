/* ==========================================================================
   Prayer Tracker - Daily Script (js/daily.js)
   يدعم فتح وتعديل أي يوم محدد من صفحة الأسبوع أو فتح اليوم الحالي تلقائياً
   ========================================================================== */

// دالة تحويل التاريخ المحلي لـ YYYY-MM-DD بدون مشاكل التوقيت العالمي (UTC)
function formatDateToYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getTodayDateString() {
    return formatDateToYYYYMMDD(new Date());
}

// 1. تحديد التاريخ النشط (سواء اليوم الحالي أو التاريخ المختار للتعديل)
function getActiveDateString() {
    const selectedDate = localStorage.getItem("prayerTracker_selectedEditDate");
    if (selectedDate) {
        return selectedDate; // استخدام اليوم المختار للتعديل
    }
    return getTodayDateString(); // استخدام اليوم الحالي بتنسيق محلي مضبوط
}

document.addEventListener("DOMContentLoaded", () => {
    // 1. استرجاع بيانات اليوم النشط أولاً
    loadSavedData();
    
    // 2. تهيئة الواجهة والعدادات
    initDateDisplay();
    fetchPrayerTimes();
    setupCountersLogic();
    setupQuranCounterLogic();
    setupEventListeners();
    
    // 3. إعادة حساب النسب بناءً على البيانات المسترجعة
    recalculateAllProgress();
});

/* ==========================================
   1. عرض التاريخ الحالي / المختار
   ========================================== */
function initDateDisplay() {
    const todayDateEl = document.getElementById("todayDate");
    if (todayDateEl) {
        const activeDateStr = getActiveDateString();
        const activeDate = new Date(activeDateStr + "T00:00:00");
        const todayStr = getTodayDateString();

        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        let formattedDate = activeDate.toLocaleDateString('ar-EG', options);

        if (activeDateStr !== todayStr) {
            formattedDate += " ✏️ (تعديل يوم سابق)";
        }

        todayDateEl.textContent = formattedDate;
    }
}

/* ==========================================
   2. جلب وعرض أوقات الصلاة (Prayer Times API)
   ========================================== */
async function fetchPrayerTimes() {
    let latitude = 30.0444;
    let longitude = 31.2357;

    const getPosition = () => {
        return new Promise((resolve, reject) => {
            if ("geolocation" in navigator) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => resolve(pos.coords),
                    (err) => reject(err),
                    { timeout: 5000 }
                );
            } else {
                reject("Geolocation not supported");
            }
        });
    };

    try {
        const coords = await getPosition();
        latitude = coords.latitude;
        longitude = coords.longitude;
    } catch (e) {
        console.log("استخدام التوقيت الافتراضي نظراً لعدم إتاحة الموقع.");
    }

    try {
        const response = await fetch(
            `https://api.aladhan.com/v1/timings?latitude=${latitude}&longitude=${longitude}&method=5`
        );
        const data = await response.json();
        if (data && data.data && data.data.timings) {
            displayPrayerTimes(data.data.timings);
        }
    } catch (error) {
        console.error("خطأ في جلب أوقات الصلاة:", error);
    }
}

function displayPrayerTimes(timings) {
    const prayerMap = {
        fajr: timings.Fajr,
        dhuhr: timings.Dhuhr,
        asr: timings.Asr,
        maghrib: timings.Maghrib,
        isha: timings.Isha
    };

    Object.keys(prayerMap).forEach(prayer => {
        const card = document.querySelector(`.prayer-card[data-prayer="${prayer}"]`);
        if (card) {
            const header = card.querySelector(".card-header h2");
            if (header && !card.querySelector(".prayer-time-badge")) {
                const timeSpan = document.createElement("span");
                timeSpan.className = "prayer-time-badge";
                
                let timeStr = prayerMap[prayer];
                let [hours, minutes] = timeStr.split(":");
                let h = parseInt(hours);
                let ampm = h >= 12 ? "م" : "ص";
                h = h % 12 || 12;
                
                timeSpan.textContent = `⏰ ${h}:${minutes} ${ampm}`;
                timeSpan.style.cssText = "font-size: 0.85rem; background: var(--primary-bg); color: var(--primary-color); padding: 2px 8px; border-radius: 12px; font-weight: 600; margin-right: 8px;";
                header.appendChild(timeSpan);
            }
        }
    });
}

/* ==========================================
   3. منطق العدادات وحاسبة التسبيحات
   ========================================== */
function setupCountersLogic() {
    document.querySelectorAll(".tasbeeh-item").forEach(item => {
        const plusBtn = item.querySelector(".plus");
        const minusBtn = item.querySelector(".minus");
        const countSpan = item.querySelector(".count-val");
        const fill = item.querySelector(".mini-progress .fill");
        const maxVal = parseInt(item.getAttribute("data-max")) || 100;

        if (plusBtn && minusBtn && countSpan) {
            plusBtn.addEventListener("click", () => {
                let current = parseInt(countSpan.textContent) || 0;
                if (current < maxVal) {
                    current++;
                    countSpan.textContent = current;
                    if (fill) fill.style.width = `${(current / maxVal) * 100}%`;
                    recalculateAllProgress();
                    saveCurrentData();
                }
            });

            minusBtn.addEventListener("click", () => {
                let current = parseInt(countSpan.textContent) || 0;
                if (current > 0) {
                    current--;
                    countSpan.textContent = current;
                    if (fill) fill.style.width = `${(current / maxVal) * 100}%`;
                    recalculateAllProgress();
                    saveCurrentData();
                }
            });
        }
    });
}

/* ==========================================
   4. منطق عداد وتحدي صفحات القرآن الكريم
   ========================================== */
function setupQuranCounterLogic() {
    const plusBtn = document.getElementById("quranPlus");
    const minusBtn = document.getElementById("quranMinus");
    const countSpan = document.getElementById("readPagesCount");
    const targetInput = document.getElementById("targetPages");

    if (plusBtn && minusBtn && countSpan) {
        plusBtn.addEventListener("click", () => {
            let current = parseInt(countSpan.textContent) || 0;
            let target = parseInt(targetInput?.value) || 1;
            
            if (current < target) {
                current++;
                countSpan.textContent = current;
                
                if (current >= target && document.getElementById("quranWird")) {
                    document.getElementById("quranWird").checked = true;
                }
                recalculateAllProgress();
                saveCurrentData();
            }
        });

        minusBtn.addEventListener("click", () => {
            let current = parseInt(countSpan.textContent) || 0;
            if (current > 0) {
                current--;
                countSpan.textContent = current;
                let target = parseInt(targetInput?.value) || 1;
                
                if (current < target && document.getElementById("quranWird")) {
                    document.getElementById("quranWird").checked = false;
                }
                recalculateAllProgress();
                saveCurrentData();
            }
        });
    }

    if (targetInput) {
        targetInput.addEventListener("input", () => {
            let target = parseInt(targetInput.value) || 1;
            let current = parseInt(countSpan?.textContent) || 0;
            if (current > target) {
                countSpan.textContent = target;
            }
            recalculateAllProgress();
            saveCurrentData();
        });
    }
}

/* ==========================================
   5. الأحداث والتفاعلات
   ========================================== */
function setupEventListeners() {
    document.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.addEventListener("change", () => {
            recalculateAllProgress();
            saveCurrentData();
        });
    });

    const notesArea = document.getElementById("notes");
    if (notesArea) {
        notesArea.addEventListener("input", saveCurrentData);
    }

    const saveBtn = document.getElementById("saveBtn");
    if (saveBtn) {
        saveBtn.addEventListener("click", () => {
            saveCurrentData();
            alert("تم حفظ البيانات بنجاح! 🌸");
        });
    }

    // تنظيف المتغير المختار عند الضغط على أي رابط يوجه لصفحة اليوم
    document.querySelectorAll('a[href*="daily.html"]').forEach(link => {
        link.addEventListener("click", () => {
            localStorage.removeItem("prayerTracker_selectedEditDate");
        });
    });
}

/* ==========================================
   6. حساب النسب وشريط تقدم القرآن + العداد الأساسي
   ========================================== */
function recalculateAllProgress() {
    const readPagesCount = parseInt(document.getElementById("readPagesCount")?.textContent) || 0;
    const targetPages = Math.max(parseInt(document.getElementById("targetPages")?.value) || 1, 1);
    const quranPercent = Math.min(Math.round((readPagesCount / targetPages) * 100), 100);
    
    if (document.getElementById("quranProgressFill")) {
        document.getElementById("quranProgressFill").style.width = `${quranPercent}%`;
    }
    if (document.getElementById("quranPercentText")) {
        document.getElementById("quranPercentText").textContent = `الإنجاز: ${quranPercent}%`;
    }

    document.querySelectorAll(".prayer-card[data-prayer]").forEach(card => {
        const checkboxes = card.querySelectorAll('input[type="checkbox"]');
        let totalItems = checkboxes.length;
        let completedItems = 0;

        checkboxes.forEach(cb => {
            if (cb.checked) completedItems++;
        });

        const tasbeehItems = card.querySelectorAll(".tasbeeh-item");
        tasbeehItems.forEach(item => {
            totalItems++;
            const current = parseInt(item.querySelector(".count-val")?.textContent) || 0;
            const maxVal = parseInt(item.getAttribute("data-max")) || 100;
            completedItems += Math.min(current / maxVal, 1);
        });

        const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
        const percentBadge = card.querySelector(".card-percent");
        if (percentBadge) percentBadge.textContent = `${percent}%`;

        updatePrayerCardStatus(card, percent);
    });

    let totalGlobalPoints = 0;
    let earnedGlobalPoints = 0;

    document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        if (cb.id !== "quranWird") {
            totalGlobalPoints++;
            if (cb.checked) earnedGlobalPoints++;
        }
    });

    document.querySelectorAll(".tasbeeh-item").forEach(item => {
        totalGlobalPoints++;
        const current = parseInt(item.querySelector(".count-val")?.textContent) || 0;
        const maxVal = parseInt(item.getAttribute("data-max")) || 100;
        earnedGlobalPoints += Math.min(current / maxVal, 1);
    });

    totalGlobalPoints++;
    earnedGlobalPoints += Math.min(readPagesCount / targetPages, 1);

    const totalPercent = totalGlobalPoints > 0 ? Math.round((earnedGlobalPoints / totalGlobalPoints) * 100) : 0;

    const mainText = document.getElementById("mainProgressText");
    const mainFill = document.getElementById("mainProgressFill");
    const mainCircle = document.querySelector(".progress-circle");

    if (mainText) mainText.textContent = `${totalPercent}%`;
    if (mainFill) mainFill.style.width = `${totalPercent}%`;
    if (mainCircle) {
        const degrees = (totalPercent / 100) * 360;
        mainCircle.style.background = `conic-gradient(var(--primary-light) ${degrees}deg, rgba(255,255,255,0.15) ${degrees}deg)`;
    }
}

/* ==========================================
   7. دالة ملخص حالة الكارت
   ========================================== */
function updatePrayerCardStatus(card, percent) {
    let statusBadge = card.querySelector(".prayer-status-summary");
    if (!statusBadge) {
        statusBadge = document.createElement("span");
        statusBadge.className = "prayer-status-summary";
        statusBadge.style.cssText = "font-size: 0.85rem; font-weight: 800; padding: 4px 10px; border-radius: 12px; margin-right: 8px; display: inline-flex; align-items: center; gap: 4px;";
        const header = card.querySelector(".card-header");
        if (header) header.appendChild(statusBadge);
    }

    if (percent === 100) {
        statusBadge.textContent = "مكتملة ✔️";
        statusBadge.style.backgroundColor = "#dcfce7";
        statusBadge.style.color = "#15803d";
        card.style.borderColor = "#22c55e";
        card.style.backgroundColor = "#f0fdf4";
    } else {
        statusBadge.textContent = "غير مكتملة ❌";
        statusBadge.style.backgroundColor = "#fee2e2";
        statusBadge.style.color = "#b91c1c";
        card.style.borderColor = "var(--border-color)";
        card.style.backgroundColor = "var(--card-bg)";
    }
}

/* ==========================================
   8. حفظ البيانات بحسب اليوم المحدد
   ========================================== */
function saveCurrentData() {
    const activeDateKey = getActiveDateString();
    const todayStr = getTodayDateString();

    const data = {
        prayers: {},
        nawafil: {
            duha: document.getElementById("duha")?.checked || false,
            shafa_witr: document.getElementById("shafa_witr")?.checked || false,
            qiyam: document.getElementById("qiyam")?.checked || false,
            tahajjud: document.getElementById("tahajjud")?.checked || false
        },
        wird: {
            morning: document.getElementById("morningAzkar")?.checked || false,
            evening: document.getElementById("eveningAzkar")?.checked || false,
            ayatKursi: document.getElementById("ayatKursi")?.checked || false,
            surahMulk: document.getElementById("surahMulk")?.checked || false,
            quranWird: document.getElementById("quranWird")?.checked || false,
            targetPages: document.getElementById("targetPages")?.value || 5,
            readPagesCount: document.getElementById("readPagesCount")?.textContent || 0
        },
        notes: document.getElementById("notes")?.value || ""
    };

    document.querySelectorAll(".prayer-card[data-prayer]").forEach(card => {
        const prayerName = card.getAttribute("data-prayer");
        data.prayers[prayerName] = { tasks: {}, counters: [] };

        card.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            const taskKey = cb.getAttribute("data-task");
            if (taskKey) data.prayers[prayerName].tasks[taskKey] = cb.checked;
        });

        card.querySelectorAll(".tasbeeh-item").forEach(item => {
            const val = parseInt(item.querySelector(".count-val")?.textContent) || 0;
            data.prayers[prayerName].counters.push(val);
        });
    });

    // حفظ البيانات لليوم المحدد
    localStorage.setItem(`prayerTracker_data_${activeDateKey}`, JSON.stringify(data));
    
    // إذا كان اليوم هو اليوم الحالي يتم التحديث المباشر للمفتاح المفرد
    if (activeDateKey === todayStr) {
        localStorage.setItem("prayerTracker_dailyData", JSON.stringify(data));
    }
}

/* ==========================================
   9. استرجاع بيانات اليوم المحدد
   ========================================== */
function loadSavedData() {
    const activeDateKey = getActiveDateString();
    const rawData = localStorage.getItem(`prayerTracker_data_${activeDateKey}`);

    // في حال عدم وجود بيانات مخزنة لهذا اليوم، يتم إعادة تعيين النماذج للحالة الافتراضية
    if (!rawData) {
        resetFormToDefault();
        return;
    }

    try {
        const saved = JSON.parse(rawData);

        // 1. استرجاع الصلوات
        if (saved.prayers) {
            Object.keys(saved.prayers).forEach(pName => {
                const card = document.querySelector(`.prayer-card[data-prayer="${pName}"]`);
                if (card) {
                    const pData = saved.prayers[pName];
                    if (pData.tasks) {
                        Object.keys(pData.tasks).forEach(tKey => {
                            const cb = card.querySelector(`input[data-task="${tKey}"]`);
                            if (cb) cb.checked = pData.tasks[tKey];
                        });
                    }
                    if (pData.counters) {
                        const tasbeehItems = card.querySelectorAll(".tasbeeh-item");
                        pData.counters.forEach((val, idx) => {
                            if (tasbeehItems[idx]) {
                                const countSpan = tasbeehItems[idx].querySelector(".count-val");
                                const fill = tasbeehItems[idx].querySelector(".mini-progress .fill");
                                const maxVal = parseInt(tasbeehItems[idx].getAttribute("data-max")) || 100;

                                if (countSpan) countSpan.textContent = val;
                                if (fill) fill.style.width = `${(val / maxVal) * 100}%`;
                            }
                        });
                    }
                }
            });
        }

        // 2. استرجاع النوافل
        if (saved.nawafil) {
            if (document.getElementById("duha")) document.getElementById("duha").checked = saved.nawafil.duha;
            if (document.getElementById("shafa_witr")) document.getElementById("shafa_witr").checked = saved.nawafil.shafa_witr;
            if (document.getElementById("qiyam")) document.getElementById("qiyam").checked = saved.nawafil.qiyam;
            if (document.getElementById("tahajjud")) document.getElementById("tahajjud").checked = saved.nawafil.tahajjud;
        }

        // 3. استرجاع الورد والأذكار
        if (saved.wird) {
            if (document.getElementById("morningAzkar")) document.getElementById("morningAzkar").checked = saved.wird.morning;
            if (document.getElementById("eveningAzkar")) document.getElementById("eveningAzkar").checked = saved.wird.evening;
            if (document.getElementById("ayatKursi")) document.getElementById("ayatKursi").checked = saved.wird.ayatKursi;
            if (document.getElementById("surahMulk")) document.getElementById("surahMulk").checked = saved.wird.surahMulk;
            if (document.getElementById("quranWird")) document.getElementById("quranWird").checked = saved.wird.quranWird;
            
            if (document.getElementById("targetPages") && saved.wird.targetPages !== undefined) {
                document.getElementById("targetPages").value = saved.wird.targetPages;
            }
            if (document.getElementById("readPagesCount") && saved.wird.readPagesCount !== undefined) {
                document.getElementById("readPagesCount").textContent = saved.wird.readPagesCount;
            }
        }

        // 4. استرجاع الملاحظات
        if (document.getElementById("notes")) {
            document.getElementById("notes").value = saved.notes || "";
        }
    } catch (e) {
        console.error("خطأ في تحميل بيانات اليوم:", e);
    }
}

// دالة تفريغ الحقول لو اليوم المحدد جديد كلياً
function resetFormToDefault() {
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('.count-val').forEach(span => span.textContent = "0");
    document.querySelectorAll('.mini-progress .fill').forEach(fill => fill.style.width = "0%");
    if (document.getElementById("readPagesCount")) document.getElementById("readPagesCount").textContent = "0";
    if (document.getElementById("notes")) document.getElementById("notes").value = "";
}