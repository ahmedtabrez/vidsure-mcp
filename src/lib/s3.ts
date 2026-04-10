import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListBucketsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { config } from '../config/index.js'

const s3 = new S3Client({
  endpoint: config.S3_ENDPOINT,
  region: config.S3_REGION,
  credentials: {
    accessKeyId: config.S3_ACCESS_KEY,
    secretAccessKey: config.S3_SECRET_KEY,
  },
  forcePathStyle: true,
})

async function ensureBucket(): Promise<void> {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: config.S3_BUCKET }))
  }
  catch {
    await s3.send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }))
  }
}

export async function ensureSessionDirectory(sessionId: string): Promise<string> {
  const key = `${sessionId}/`
  try {
    await ensureBucket()
    await s3.send(new PutObjectCommand({
      Bucket: config.S3_BUCKET,
      Key: key,
      Body: '',
    }))
  }
  catch {
    console.warn(`[s3] MinIO unavailable — skipping directory creation for ${key}`)
  }
  return key
}

export async function putObject(key: string, data: globalThis.Buffer | string): Promise<void> {
  await ensureBucket()
  await s3.send(new PutObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: key,
    Body: data,
  }))
}

export async function getObject(key: string): Promise<string> {
  const response = await s3.send(new GetObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: key,
  }))
  return await response.Body!.transformToString()
}

export async function listObjects(prefix: string): Promise<string[]> {
  const response = await s3.send(new ListObjectsV2Command({
    Bucket: config.S3_BUCKET,
    Prefix: prefix,
  }))
  return (response.Contents ?? []).map(obj => obj.Key!).filter(Boolean)
}

export async function checkConnection(): Promise<{ ok: boolean, error?: string }> {
  try {
    await s3.send(new ListBucketsCommand({}))
    return { ok: true }
  }
  catch (err) {
    return { ok: false, error: (err as Error).message }
  }
}
