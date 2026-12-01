"use strict";

const yearElement = document.querySelector("#current-year");
const tipButton = document.querySelector("#tip-button");
const tipMessage = document.querySelector("#tip-message");

if (yearElement) {
  yearElement.textContent = String(new Date().getFullYear());
}

if (tipButton && tipMessage) {
  tipButton.addEventListener("click", () => {
    const isExpanded = tipButton.getAttribute("aria-expanded") === "true";
    tipButton.setAttribute("aria-expanded", String(!isExpanded));
    tipMessage.hidden = isExpanded;
    tipButton.textContent = isExpanded ? "Show a tip" : "Got it";
  });
}
