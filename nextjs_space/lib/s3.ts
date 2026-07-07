
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { createS3Client, getBucketConfig } from './aws-config'

const s3Client = createS3Client()
const { bucketName, folderPrefix } = getBucketConfig()

export async function uploadFile(buffer: Buffer, fileName: string): Promise<string> {
  try {
    const key = `${folderPrefix}uploads/${Date.now()}-${fileName}`
    
    console.log('[S3 Upload] Iniciando upload...')
    console.log('[S3 Upload] Bucket:', bucketName)
    console.log('[S3 Upload] Key:', key)
    console.log('[S3 Upload] File size:', buffer.length)
    
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: getContentType(fileName)
    })

    await s3Client.send(command)
    
    console.log('[S3 Upload] Upload concluído com sucesso!')
    return key // Retorna o caminho completo (cloud_storage_path)
  } catch (error: any) {
    console.error('[S3 Upload] Erro ao fazer upload:', error)
    console.error('[S3 Upload] Error code:', error?.code)
    console.error('[S3 Upload] Error message:', error?.message)
    throw new Error(`Erro ao fazer upload para S3: ${error?.message || 'Erro desconhecido'}`)
  }
}

export async function downloadFile(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key
  })

  return await getSignedUrl(s3Client, command, { expiresIn: 3600 })
}

export async function deleteFile(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: bucketName,
    Key: key
  })

  await s3Client.send(command)
}

export async function renameFile(oldKey: string, newKey: string): Promise<void> {
  // S3 não tem rename nativo, precisa fazer copy + delete
  // Por simplicidade, vamos manter esta função para compatibilidade futura
  throw new Error('Rename não implementado ainda')
}

function getContentType(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase()
  
  switch (extension) {
    case 'png':
      return 'image/png'
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'gif':
      return 'image/gif'
    case 'webp':
      return 'image/webp'
    case 'svg':
      return 'image/svg+xml'
    default:
      return 'application/octet-stream'
  }
}
