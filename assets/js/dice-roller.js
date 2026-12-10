/**
 * RPGZine - Interactive Dice Roller Widget
 */

(function () {
  document.addEventListener('DOMContentLoaded', function () {
    // Create Dice Roller Modal HTML structure dynamically
    const modalHTML = `
      <div id="dice-modal-overlay" class="dice-modal-overlay" aria-hidden="true">
        <div class="dice-modal" role="dialog" aria-modal="true" aria-labelledby="dice-modal-title" aria-describedby="dice-modal-desc">
          <button type="button" class="close-modal" id="close-dice-modal" aria-label="Fechar rolador de dados"><span aria-hidden="true">&times;</span></button>
          <h3 id="dice-modal-title" style="margin-top:0; color: var(--accent-gold); font-family: var(--font-heading);">
            Dado do destino
          </h3>
          <p id="dice-modal-desc" style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 15px;">
            Escolha o dado para realizar a rolagem:
          </p>
          <div class="dice-grid">
            <button type="button" class="dice-chip" data-sides="4" aria-pressed="false">d4</button>
            <button type="button" class="dice-chip" data-sides="6" aria-pressed="false">d6</button>
            <button type="button" class="dice-chip" data-sides="8" aria-pressed="false">d8</button>
            <button type="button" class="dice-chip" data-sides="10" aria-pressed="false">d10</button>
            <button type="button" class="dice-chip" data-sides="12" aria-pressed="false">d12</button>
            <button type="button" class="dice-chip" data-sides="20" aria-pressed="false">d20</button>
            <button type="button" class="dice-chip" data-sides="100" aria-pressed="false">d100</button>
          </div>
          <div class="dice-result-box">
            <div id="dice-result-label" style="font-size: 0.85rem; color: var(--text-muted);">Clique em um dado acima</div>
            <div id="dice-result-num" class="dice-result-num" aria-hidden="true">-</div>
            <div id="dice-sr-status" class="sr-only" aria-live="polite" aria-atomic="true"></div>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const modalOverlay = document.getElementById('dice-modal-overlay');
    const modalDialog = modalOverlay ? modalOverlay.querySelector('.dice-modal') : null;
    const closeBtn = document.getElementById('close-dice-modal');
    const resultLabel = document.getElementById('dice-result-label');
    const resultNum = document.getElementById('dice-result-num');
    const srStatus = document.getElementById('dice-sr-status');
    const diceChips = document.querySelectorAll('.dice-chip');

    let rollInterval = null;
    let lastFocusedElement = null;

    function stopActiveRoll() {
      if (rollInterval !== null) {
        clearInterval(rollInterval);
        rollInterval = null;
      }
    }

    function getFocusableElements() {
      if (!modalDialog) return [];
      return Array.prototype.slice.call(
        modalDialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );
    }

    // Function to open modal
    function openModal() {
      if (!modalOverlay) return;
      lastFocusedElement = document.activeElement;
      modalOverlay.classList.add('active');
      modalOverlay.setAttribute('aria-hidden', 'false');
      const focusTarget = diceChips.length > 0 ? diceChips[0] : closeBtn;
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus();
      }
    }

    window.openDiceRoller = openModal;

    // Function to close modal
    function closeModal() {
      if (!modalOverlay || !modalOverlay.classList.contains('active')) return;
      stopActiveRoll();
      modalOverlay.classList.remove('active');
      modalOverlay.setAttribute('aria-hidden', 'true');
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
      lastFocusedElement = null;
    }

    // Delegated click handler for trigger buttons (avoids inline onclick ReferenceError race)
    document.addEventListener('click', function (e) {
      const trigger = e.target && typeof e.target.closest === 'function'
        ? e.target.closest('[data-open-dice-roller]')
        : null;
      if (trigger) {
        e.preventDefault();
        openModal();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    if (modalOverlay) {
      modalOverlay.addEventListener('click', function (e) {
        if (e.target === modalOverlay) {
          closeModal();
        }
      });
    }

    // Keyboard accessibility: Escape to close and Tab focus trap inside dialog
    document.addEventListener('keydown', function (e) {
      if (!modalOverlay || !modalOverlay.classList.contains('active')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }

      if (e.key === 'Tab') {
        const focusable = getFocusableElements();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Dice rolling logic with animation
    diceChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        // Marca o dado clicado como ativo
        diceChips.forEach(function (c) {
          c.classList.remove('active');
          c.setAttribute('aria-pressed', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
        const sides = parseInt(chip.getAttribute('data-sides'), 10);
        rollDice(sides);
      });
    });

    function rollDice(sides) {
      stopActiveRoll();

      resultLabel.textContent = `Rolando d${sides}...`;
      resultNum.style.transform = 'scale(0.8)';
      resultNum.style.opacity = '0.5';

      let counter = 0;
      rollInterval = setInterval(function () {
        const temp = Math.floor(Math.random() * sides) + 1;
        resultNum.textContent = temp;
        counter++;
        if (counter > 8) {
          stopActiveRoll();
          const finalResult = Math.floor(Math.random() * sides) + 1;
          resultNum.textContent = finalResult;
          resultNum.style.transform = 'scale(1)';
          resultNum.style.opacity = '1';

          if (sides === 20 && finalResult === 20) {
            resultLabel.textContent = `🎯 Crítico! (d20)`;
            resultNum.style.color = 'var(--accent-emerald)';
            if (srStatus) srStatus.textContent = `Crítico! Resultado 20 no d20.`;
          } else if (sides === 20 && finalResult === 1) {
            resultLabel.textContent = `💀 Falha Crítica! (d20)`;
            resultNum.style.color = 'var(--accent-ruby)';
            if (srStatus) srStatus.textContent = `Falha crítica! Resultado 1 no d20.`;
          } else {
            resultLabel.textContent = `Resultado no d${sides}:`;
            resultNum.style.color = 'var(--accent-gold)';
            if (srStatus) srStatus.textContent = `Resultado no d${sides}: ${finalResult}.`;
          }
        }
      }, 50);
    }
  });
})();
