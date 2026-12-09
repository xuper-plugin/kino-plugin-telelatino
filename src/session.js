// Sesión del portal: scalar → pub (field164) → key_d → cookies d/s (+ t del login).
import {
  randomScalar,
  field164,
  deriveKeyD,
  mintCookieS,
  mintCookieD,
} from "./crypto.js";

export function sessionFromScalar(scalar) {
  const pub = field164(scalar);
  return {
    scalar,
    pub,
    keyD: deriveKeyD(scalar),
    cookieD: mintCookieD(scalar),
    cookieS: mintCookieS(pub),
    userToken: "",
    userId: "",
    sn: "",
  };
}

export function newSession() {
  return sessionFromScalar(randomScalar());
}

export function cookieHeader(sess) {
  return `d=${sess.cookieD};s=${sess.cookieS}`;
}
