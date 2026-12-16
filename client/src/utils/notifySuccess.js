export const SUCCESS_EVENT = 'chronos:success';

export function notifySuccess(message) {
    window.dispatchEvent(new CustomEvent(SUCCESS_EVENT, { detail: { message } }));
}
