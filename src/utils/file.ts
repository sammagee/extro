import Hex from 'crypto-js/enc-hex'
import sha1 from 'crypto-js/sha1'

export function filehash(path: string, domain: string = 'HomeDomain'): string {
  return Hex.stringify(sha1(`${domain}-${path}`));
}
