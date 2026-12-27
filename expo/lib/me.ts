import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { type GetMeOutput, getMe } from "./api.gen";

let cached: GetMeOutput | null = null;

/** Who is signed in and their role; refreshed whenever a screen gains focus, with the last answer shown meanwhile. */
export function useMe(): GetMeOutput | null {
  const [me, setMe] = useState(cached);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      getMe()
        .then((next) => {
          cached = next;
          if (live) setMe(next);
        })
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }, []),
  );
  return me;
}

export function rememberMe(next: GetMeOutput) {
  cached = next;
}

export function forgetMe() {
  cached = null;
}

export function isAdmin(role: GetMeOutput["role"] | undefined): boolean {
  return role === "admin" || role === "super_admin";
}
