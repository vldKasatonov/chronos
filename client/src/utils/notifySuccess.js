export const SUCCESS_EVENT = 'chronos:success';

// Shows a green toast: "Your changes are saved".
export function notifySuccess(message) {
    window.dispatchEvent(new CustomEvent(SUCCESS_EVENT, { detail: { message } }));
}
