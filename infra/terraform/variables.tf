variable "region" {
  description = "Región de AWS donde se despliega la instancia"
  type        = string
  default     = "us-east-1"
}

variable "project" {
  description = "Prefijo de nombres y etiquetas"
  type        = string
  default     = "juice-shop"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,20}$", var.project))
    error_message = "El nombre del proyecto debe ser minúsculas, números o guiones, entre 3 y 21 caracteres."
  }
}

variable "vpc_id" {
  description = "VPC existente donde se crea la instancia"
  type        = string
}

variable "vpc_cidr" {
  description = "CIDR de la VPC; limita la salida HTTPS al proxy interno"
  type        = string
  default     = "10.0.0.0/16"

  validation {
    condition     = can(cidrhost(var.vpc_cidr, 0))
    error_message = "vpc_cidr debe ser un CIDR válido."
  }
}

variable "subnet_id" {
  description = "Subred privada (sin ruta directa a Internet) para la instancia"
  type        = string
}

variable "instance_type" {
  description = "Tipo de instancia; t3.small cubre el taller"
  type        = string
  default     = "t3.small"
}

variable "allowed_cidr" {
  description = "CIDR administrativo autorizado a HTTPS; no usar 0.0.0.0/0"
  type        = string

  validation {
    condition     = var.allowed_cidr != "0.0.0.0/0"
    error_message = "El rango administrativo no puede ser 0.0.0.0/0."
  }
}
