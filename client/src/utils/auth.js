const TOKEN_KEY = "financialai_token";
const USER_KEY = "financialai_user";

// Save authentication details after successful login.
export function saveAuth(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Get the saved JWT token.
export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

// Get the saved user information.
export function getUser() {
    const user = localStorage.getItem(USER_KEY);

    return user ? JSON.parse(user) : null;
}

// Remove authentication details during logout.
export function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

// Check whether a token exists.
export function isAuthenticated() {
    return Boolean(getToken());
}
