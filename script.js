const input = document.getElementById('inputboxs');
const buttons = document.querySelectorAll('.keypad button');
const historyList = document.getElementById('historyList');

let justEvaluated = false;
let history = [];

// Handle mouse clicks on calculator buttons.
buttons.forEach((button) => {
    button.addEventListener('click', () => handleInput(button.innerText));
});

// Allow typing numbers/operators from the keyboard.
document.addEventListener('keydown', (event) => {
    const editingKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab'];
    const keyMap = {
        Enter: '=',
        Backspace: 'DEL',
        Escape: 'AC',
        x: '*',
        X: '*',
    };

    const value = keyMap[event.key] || event.key;
    const allowedKeys = /^[0-9+\-*/%.]$/.test(value) || ['=', 'DEL', 'AC'].includes(value);

    if (event.ctrlKey || event.metaKey || editingKeys.includes(event.key)) {
        return;
    }

    if (!allowedKeys) {
        event.preventDefault();
        return;
    }

    event.preventDefault();
    handleInput(value);
});

// Remove invalid characters if someone pastes text into the display.
input.addEventListener('input', () => {
    input.value = input.value.replace(/[^0-9+\-*/%.]/g, '');
});

// Routes each button or keyboard value to the correct calculator action.
function handleInput(value) {
    const currentValue = input.value || '';
    const cursorPos = input.selectionStart || currentValue.length;

    if (value === '=') {
        evaluateExpression(currentValue);
        return;
    }

    if (value === 'AC') {
        input.value = '';
        justEvaluated = false;
        setCursorPos(0);
        input.focus();
        return;
    }

    if (value === 'DEL') {
        deleteBeforeCursor(currentValue, cursorPos);
        return;
    }

    const isNumberOrDot = /^[0-9.]$/.test(value);
    let nextValue = currentValue;
    let nextCursorPos = cursorPos;

    if (justEvaluated && isNumberOrDot) {
        nextValue = '';
        nextCursorPos = 0;
    }

    justEvaluated = false;

    if (nextValue === '0' && isNumberOrDot && value !== '.') {
        input.value = value;
        setCursorPos(1);
    } else {
        input.value = nextValue.slice(0, nextCursorPos) + value + nextValue.slice(nextCursorPos);
        setCursorPos(nextCursorPos + value.length);
    }

    input.focus();
}

// Calculates the current expression and stores successful results in history.
function evaluateExpression(currentValue) {
    try {
        const expression = currentValue.trim();

        if (expression === '') {
            input.value = '0';
        } else {
            const result = calculate(expression);
            input.value = result;
            addToHistory(expression, result);
        }
    } catch {
        input.value = 'Error';
    }

    justEvaluated = true;
    setCursorPos(input.value.length);
    input.focus();
}

// Converts the display text into a safe math expression and returns the result.
function calculate(value) {
    let expression = value.replace(/x/gi, '*').replace(/÷/g, '/');

    // Treat "200+10%" as "200 + 10 percent of 200".
    expression = expression.replace(
        /(\d+(?:\.\d+)?)([+\-])(\d+(?:\.\d+)?)%/g,
        (match, number, operator, percent) => `${number}${operator}(${number}*${percent}/100)`
    );

    // Treat standalone percentages like "10%" as "0.1".
    expression = expression.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

    if (!/^[0-9+\-*/().\s]+$/.test(expression)) {
        throw new Error('Invalid expression');
    }

    const result = Function(`"use strict"; return (${expression})`)();

    if (!Number.isFinite(result)) {
        throw new Error('Invalid result');
    }

    return Number.isInteger(result) ? String(result) : String(Number(result.toFixed(10)));
}

// Deletes one character before the cursor.
function deleteBeforeCursor(currentValue, cursorPos) {
    if (justEvaluated || currentValue === '') {
        input.value = '';
        setCursorPos(0);
    } else if (cursorPos > 0) {
        input.value = currentValue.slice(0, cursorPos - 1) + currentValue.slice(cursorPos);
        setCursorPos(cursorPos - 1);
    }

    justEvaluated = false;
    input.focus();
}

// Adds a calculation to history and keeps only the latest 20 items.
function addToHistory(expression, result) {
    const lastItem = history[history.length - 1];

    if (expression === '0' || (lastItem && lastItem.expression === expression && lastItem.result === result)) {
        return;
    }

    history.push({ expression, result });
    history = history.slice(-20);
    renderHistory();
}

// Rebuilds the history list and scrolls to the newest calculation.
function renderHistory() {
    if (history.length === 0) {
        historyList.innerHTML = '<li class="empty-history">No calculations yet</li>';
        return;
    }

    historyList.innerHTML = history
        .map((item) => `<li><span>${item.expression}</span><span class="result">${item.result}</span></li>`)
        .join('');
    historyList.scrollTop = historyList.scrollHeight;
}

// Restores the cursor after JavaScript changes the input value.
function setCursorPos(pos) {
    setTimeout(() => {
        input.setSelectionRange(pos, pos);
    }, 0);
}
