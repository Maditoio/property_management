import { authOptions } from './src/lib/auth-options'

async function testAuth() {
  console.log('\n=== Testing Auth Provider ===\n')
  
  const provider = authOptions.providers[0] as any
  
  if (!provider.authorize) {
    console.log('No authorize function found')
    return
  }
  
  const result = await provider.authorize({
    email: 'admin@demo.com',
    password: 'admin123'
  })
  
  console.log('\n=== Authorization Result ===')
  console.log(result)
}

testAuth().catch(console.error)
