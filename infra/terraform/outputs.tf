output "instance_id" {
  description = "ID de la instancia de aplicación"
  value       = aws_instance.app.id
}

output "security_group_id" {
  description = "Grupo de seguridad de la aplicación"
  value       = aws_security_group.app.id
}

output "backups_bucket" {
  description = "Bucket cifrado de copias de seguridad"
  value       = aws_s3_bucket.backups.bucket
}

output "backups_kms_key" {
  description = "Clave KMS usada por el bucket"
  value       = aws_kms_key.backups.arn
}
