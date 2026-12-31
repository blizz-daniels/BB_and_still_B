// Private production supplement. Only the two missing tracks are transported.
// Remaining tracks come from the already verified player motion table.
import { brotliDecompressSync, inflateSync, deflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'
export function assembleCover(input, supplement) {
  const data = Buffer.from(input, 'base64')
  if (createHash('sha256').update(data).digest('hex') !== 'fb21b7ee60ef4b6352931212502ead546ece6c4d2a7329c349b47a97c6ee2db0')
    throw Error('Wrong West Island cover revision')
  const bytes = brotliDecompressSync(data)
  const source = JSON.parse(inflateSync(supplement)).takes
  const takes = {}
  for (const name of ['LowLeft','LowRight','ShoulderAim','WeaponKick','ArmedRun','ArmedWalk']) {
    if (!source[name]?.keys) throw Error('Missing player motion '+name)
    takes[name] = source[name]
  }
  let pos=0
  for (const [id,name] of [[397,'CrouchIdle'],[398,'CrouchAim']]) {
    const keys = Buffer.alloc(64*182)
    for(let axis=0;axis<91;axis++){
      let value=0
      for(let frame=0;frame<64;frame++){
        value=(value+bytes.readUInt16LE(pos))&65535
        pos+=2
        keys.writeUInt16LE(value,182*frame+axis*2)
      }
    }
    takes[name]={id,frames:63,length:2.0999999046325684,keys:keys.toString('base64')}
  }
  return deflateSync(JSON.stringify({version:1,takes}), {level:9})
}
