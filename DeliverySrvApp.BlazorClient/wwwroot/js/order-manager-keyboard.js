window.orderManagerKeyboard = {
    _dotNetRef: null,
    _handler: null,

    register: function (dotNetRef) {
        this._dotNetRef = dotNetRef;
        this._handler = function (e) {
            // Skip when an input-like element is focused
            var tag = document.activeElement && document.activeElement.tagName ? document.activeElement.tagName.toLowerCase() : '';
            var isEditable = document.activeElement && document.activeElement.isContentEditable;
            if (['input', 'textarea', 'select'].indexOf(tag) !== -1 || isEditable) {
                if (e.key === 'Escape') {
                    dotNetRef.invokeMethodAsync('OnKeyboardShortcut', 'Escape');
                }
                return;
            }

            var handled = false;
            switch (e.key) {
                case 'n':
                case 'r':
                case 'Delete':
                case 'Escape':
                    handled = true;
                    dotNetRef.invokeMethodAsync('OnKeyboardShortcut', e.key);
                    break;
            }
            if (handled) {
                e.preventDefault();
            }
        };
        document.addEventListener('keydown', this._handler);
    },

    unregister: function () {
        if (this._handler) {
            document.removeEventListener('keydown', this._handler);
            this._handler = null;
        }
        this._dotNetRef = null;
    }
};
