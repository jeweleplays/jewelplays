// Legacy WebViews on older tablets predate Element.replaceChildren.
if (!Element.prototype.replaceChildren) {
  Object.defineProperty(Element.prototype, 'replaceChildren', {
    configurable: true, writable: true,
    value: function (...nodes) {
      const content = document.createDocumentFragment();
      content.append(...nodes);
      this.textContent = '';
      this.appendChild(content);
    }
  });
}
