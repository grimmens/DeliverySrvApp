import dxNotify from 'devextreme/ui/notify';

const basePosition = { at: 'top right', my: 'top right', offset: '0 20' };

export function notifySuccess(message) {
    dxNotify({ message, type: 'success', displayTime: 3000, position: basePosition });
}

export function notifyError(message) {
    dxNotify({ message, type: 'error', displayTime: 5000, position: basePosition });
}

export function notifyWarning(message) {
    dxNotify({ message, type: 'warning', displayTime: 4000, position: basePosition });
}
