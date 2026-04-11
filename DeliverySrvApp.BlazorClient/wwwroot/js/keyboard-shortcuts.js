window.keyboardShortcuts = {
    _dotNetRef: null,
    init: function(dotNetRef) {
        this._dotNetRef = dotNetRef;
        this._handler = (e) => {
            // Don't trigger when typing in inputs
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

            switch(e.key) {
                case 'n': case 'N':
                    e.preventDefault();
                    dotNetRef.invokeMethodAsync('OnKeyN');
                    break;
                case 'r': case 'R':
                    e.preventDefault();
                    dotNetRef.invokeMethodAsync('OnKeyR');
                    break;
                case 'Delete':
                    e.preventDefault();
                    dotNetRef.invokeMethodAsync('OnKeyDelete');
                    break;
                case 'Escape':
                    e.preventDefault();
                    dotNetRef.invokeMethodAsync('OnKeyEscape');
                    break;
            }
        };
        document.addEventListener('keydown', this._handler);
    },
    dispose: function() {
        if (this._handler) {
            document.removeEventListener('keydown', this._handler);
            this._handler = null;
        }
        this._dotNetRef = null;
    }
};
