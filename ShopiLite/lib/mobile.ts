// Keep phone numbers as strings so subscriber numbers can start with zero.
export function chileanMobile(input: string) {
  const compact = input.trim().replace(/[\s().-]/g, "");
  const match = /^(?:\+?56)?9(\d{8})$/.exec(compact);
  return match ? "+569" + match[1] : "";
}

export function subscriberInput(input: string) {
  const mobile = chileanMobile(input);
  return mobile ? mobile.slice(4) : input.replace(/[\s.-]/g, "");
}
