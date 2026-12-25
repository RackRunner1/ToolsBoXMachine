(() => {
  const deleteBtn = document.getElementById("delete-all-data-btn");
  const finalConfirmBtn = document.getElementById("delete-data-final-confirm");
  const modals = document.querySelectorAll(".modal-overlay");

  function hideAll() {
    modals.forEach((modal) => modal.classList.remove("show"));
  }

  function showModal(id) {
    hideAll();
    document.getElementById(id).classList.add("show");
  }

  function deleteAllData() {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("tbxm_"))
      .forEach((key) => localStorage.removeItem(key));
    document.cookie.split(";")
      .map((cookie) => cookie.split("=")[0].trim())
      .filter((name) => name.startsWith("tbxm_"))
      .forEach((name) => {
        document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
      });
  }

  deleteBtn.addEventListener("click", () => showModal("delete-data-modal-1"));

  document.getElementById("delete-data-cancel-1").addEventListener("click", hideAll);
  document.getElementById("delete-data-cancel-2").addEventListener("click", hideAll);
  document.getElementById("delete-data-cancel-3").addEventListener("click", hideAll);
  document.getElementById("delete-data-continue-1").addEventListener("click", () => showModal("delete-data-modal-2"));
  document.getElementById("delete-data-continue-2").addEventListener("click", () => showModal("delete-data-modal-3"));

  finalConfirmBtn.addEventListener("click", () => {
    deleteAllData();
    showModal("delete-data-modal-done");
  });

  document.getElementById("delete-data-done").addEventListener("click", hideAll);

  modals.forEach((modal) => {
    let pressStartedOnBackdrop = false;
    modal.addEventListener("pointerdown", (e) => {
      pressStartedOnBackdrop = e.target === modal;
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal && pressStartedOnBackdrop) hideAll();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideAll();
  });
})();
