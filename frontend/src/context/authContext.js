
import { createContext } from "react";

/**
 * @typedef {Object} AuthUser
 * @property {number} id
 * @property {string} full_name
 * @property {string} email
 */

/**
 * @typedef {Object} AuthContextValue
 * @property {AuthUser | null} user
 * @property {boolean} loading
 * @property {(data: {full_name: string, email: string, password: string}) => Promise<any>} register
 * @property {(data: {email: string, password: string}) => Promise<any>} login
 * @property {() => Promise<void>} logout
 */

/** @type {import("react").Context<AuthContextValue | null>} */
const AuthContext = createContext(null);

export default AuthContext;
