-- MySQL dump 10.13  Distrib 8.0.19, for Win64 (x86_64)
--
-- Host: localhost    Database: globsuite
-- ------------------------------------------------------
-- Server version	8.0.19

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resource_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resource_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` char(39) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changes_snapshot` json NOT NULL,
  `timestamp` datetime(6) NOT NULL,
  `company_id` bigint DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `audit_logs_company_id_b40e41da_fk_companies_id` (`company_id`),
  KEY `audit_logs_user_id_752b0e2b_fk_platform_users_id` (`user_id`),
  KEY `audit_logs_action_327a0be3` (`action`),
  KEY `audit_logs_resource_type_15664bb7` (`resource_type`),
  KEY `audit_logs_timestamp_f7429021` (`timestamp`),
  CONSTRAINT `audit_logs_company_id_b40e41da_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `audit_logs_user_id_752b0e2b_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `auth_group`
--

DROP TABLE IF EXISTS `auth_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `auth_group_permissions`
--

DROP TABLE IF EXISTS `auth_group_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (`group_id`,`permission_id`),
  KEY `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `auth_permission`
--

DROP TABLE IF EXISTS `auth_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_permission` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type_id` int NOT NULL,
  `codename` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_permission_content_type_id_codename_01ab375a_uniq` (`content_type_id`,`codename`),
  CONSTRAINT `auth_permission_content_type_id_2f476e4b_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=141 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `commission_rules`
--

DROP TABLE IF EXISTS `commission_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `commission_rules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `commission_percentage` decimal(5,2) NOT NULL,
  `fixed_commission_amount` decimal(12,2) NOT NULL,
  `renewal_commission_percentage` decimal(5,2) NOT NULL,
  `distributor_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `commission_rules_distributor_id_product_id_fd30ff27_uniq` (`distributor_id`,`product_id`),
  KEY `commission_rules_product_id_d47fe3eb_fk_products_id` (`product_id`),
  KEY `commission_rules_created_at_4870d206` (`created_at`),
  KEY `commission_rules_is_deleted_e7bab023` (`is_deleted`),
  CONSTRAINT `commission_rules_distributor_id_4c375874_fk_companies_id` FOREIGN KEY (`distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `commission_rules_product_id_d47fe3eb_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `commission_transactions`
--

DROP TABLE IF EXISTS `commission_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `commission_transactions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `settled_at` datetime(6) DEFAULT NULL,
  `distributor_id` bigint NOT NULL,
  `invoice_id` bigint NOT NULL,
  `source_company_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `commission_transactions_distributor_id_61d2b7d0_fk_companies_id` (`distributor_id`),
  KEY `commission_transactions_invoice_id_c7dc2dfa_fk_invoices_id` (`invoice_id`),
  KEY `commission_transacti_source_company_id_c22bb459_fk_companies` (`source_company_id`),
  KEY `commission_transactions_created_at_e50d658f` (`created_at`),
  KEY `commission_transactions_is_deleted_14e4b444` (`is_deleted`),
  CONSTRAINT `commission_transacti_source_company_id_c22bb459_fk_companies` FOREIGN KEY (`source_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `commission_transactions_distributor_id_61d2b7d0_fk_companies_id` FOREIGN KEY (`distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `commission_transactions_invoice_id_c7dc2dfa_fk_invoices_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `companies`
--

DROP TABLE IF EXISTS `companies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `companies` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `registration_number` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tax_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `website` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `business_email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `postal_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `industry` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `distribution_level` int unsigned NOT NULL,
  `max_sub_distributor_limit` int unsigned NOT NULL,
  `max_customer_limit` int unsigned NOT NULL,
  `discount_limit_percentage` decimal(5,2) NOT NULL,
  `hierarchy_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `company_type_id` bigint NOT NULL,
  `parent_company_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `registration_number` (`registration_number`),
  KEY `companies_company_type_id_449e6f7b_fk_company_types_id` (`company_type_id`),
  KEY `companies_status_eaa2cb_idx` (`status`,`company_type_id`),
  KEY `companies_parent__a7e152_idx` (`parent_company_id`,`status`),
  KEY `companies_hierarc_598dff_idx` (`hierarchy_path`),
  KEY `companies_created_at_16e8884f` (`created_at`),
  KEY `companies_is_deleted_bf5f0bdc` (`is_deleted`),
  KEY `companies_name_2cc40419` (`name`),
  KEY `companies_business_email_8ee4e6db` (`business_email`),
  KEY `companies_country_8a50f3ad` (`country`),
  KEY `companies_status_daa4b99a` (`status`),
  KEY `companies_hierarchy_path_9a471a0b` (`hierarchy_path`),
  CONSTRAINT `companies_company_type_id_449e6f7b_fk_company_types_id` FOREIGN KEY (`company_type_id`) REFERENCES `company_types` (`id`),
  CONSTRAINT `companies_parent_company_id_7949ee4d_fk_companies_id` FOREIGN KEY (`parent_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `companies_chk_1` CHECK ((`distribution_level` >= 0)),
  CONSTRAINT `companies_chk_2` CHECK ((`max_sub_distributor_limit` >= 0)),
  CONSTRAINT `companies_chk_3` CHECK ((`max_customer_limit` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `company_registrations`
--

DROP TABLE IF EXISTS `company_registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_registrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `company_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `registration_number` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `website` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `industry` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_person` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `business_email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `requested_products` json NOT NULL,
  `terms_accepted` tinyint(1) NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reviewed_at` datetime(6) DEFAULT NULL,
  `review_notes` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `company_type_id` bigint NOT NULL,
  `created_company_id` bigint DEFAULT NULL,
  `parent_distributor_id` bigint DEFAULT NULL,
  `reviewed_by_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `created_company_id` (`created_company_id`),
  KEY `company_registration_company_type_id_846f5f48_fk_company_t` (`company_type_id`),
  KEY `company_registration_parent_distributor_i_18092d27_fk_companies` (`parent_distributor_id`),
  KEY `company_registration_reviewed_by_id_ca960187_fk_platform_` (`reviewed_by_id`),
  KEY `company_registrations_created_at_c091e4d2` (`created_at`),
  KEY `company_registrations_is_deleted_57885bc1` (`is_deleted`),
  CONSTRAINT `company_registration_company_type_id_846f5f48_fk_company_t` FOREIGN KEY (`company_type_id`) REFERENCES `company_types` (`id`),
  CONSTRAINT `company_registration_created_company_id_a30a7e5b_fk_companies` FOREIGN KEY (`created_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `company_registration_parent_distributor_i_18092d27_fk_companies` FOREIGN KEY (`parent_distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `company_registration_reviewed_by_id_ca960187_fk_platform_` FOREIGN KEY (`reviewed_by_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `company_types`
--

DROP TABLE IF EXISTS `company_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_types` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `can_distribute` tinyint(1) NOT NULL,
  `max_downstream_depth` int unsigned DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  CONSTRAINT `company_types_chk_1` CHECK ((`max_downstream_depth` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `distribution_territories`
--

DROP TABLE IF EXISTS `distribution_territories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `distribution_territories` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `region` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_exclusive` tinyint(1) NOT NULL,
  `distributor_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `distribution_territories_distributor_id_bd2ec830_fk_companies_id` (`distributor_id`),
  KEY `distribution_territories_created_at_368450d9` (`created_at`),
  KEY `distribution_territories_is_deleted_fee540fc` (`is_deleted`),
  CONSTRAINT `distribution_territories_distributor_id_bd2ec830_fk_companies_id` FOREIGN KEY (`distributor_id`) REFERENCES `companies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_admin_log`
--

DROP TABLE IF EXISTS `django_admin_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_admin_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action_time` datetime(6) NOT NULL,
  `object_id` longtext COLLATE utf8mb4_unicode_ci,
  `object_repr` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action_flag` smallint unsigned NOT NULL,
  `change_message` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type_id` int DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (`content_type_id`),
  KEY `django_admin_log_user_id_c564eba6_fk_platform_users_id` (`user_id`),
  CONSTRAINT `django_admin_log_content_type_id_c4bce8eb_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`),
  CONSTRAINT `django_admin_log_user_id_c564eba6_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`),
  CONSTRAINT `django_admin_log_chk_1` CHECK ((`action_flag` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_content_type`
--

DROP TABLE IF EXISTS `django_content_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_content_type` (
  `id` int NOT NULL AUTO_INCREMENT,
  `app_label` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `django_content_type_app_label_model_76bd3d3b_uniq` (`app_label`,`model`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_migrations`
--

DROP TABLE IF EXISTS `django_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_migrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `app` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `applied` datetime(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_session`
--

DROP TABLE IF EXISTS `django_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_session` (
  `session_key` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `session_data` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expire_date` datetime(6) NOT NULL,
  PRIMARY KEY (`session_key`),
  KEY `django_session_expire_date_a5c62663` (`expire_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `employee_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `job_title` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_joining` date NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `company_id` bigint NOT NULL,
  `unit_id` bigint DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `employees_company_id_employee_code_4f2a5b5d_uniq` (`company_id`,`employee_code`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `employees_unit_id_00f9e0c5_fk_organization_units_id` (`unit_id`),
  KEY `employees_created_at_4657ac82` (`created_at`),
  KEY `employees_is_deleted_1d6e26e1` (`is_deleted`),
  KEY `employees_employee_code_fb7b3924` (`employee_code`),
  CONSTRAINT `employees_company_id_1ba761ad_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `employees_unit_id_00f9e0c5_fk_organization_units_id` FOREIGN KEY (`unit_id`) REFERENCES `organization_units` (`id`),
  CONSTRAINT `employees_user_id_c7f7a3f4_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `invoice_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  `tax_percentage` decimal(5,2) NOT NULL,
  `tax_amount` decimal(12,2) NOT NULL,
  `discount_amount` decimal(12,2) NOT NULL,
  `total_amount` decimal(12,2) NOT NULL,
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `issue_date` date NOT NULL,
  `due_date` date NOT NULL,
  `paid_date` date DEFAULT NULL,
  `line_items` json NOT NULL,
  `company_id` bigint NOT NULL,
  `license_id` bigint DEFAULT NULL,
  `subscription_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `invoice_number` (`invoice_number`),
  KEY `invoices_company_id_88ec16f4_fk_companies_id` (`company_id`),
  KEY `invoices_license_id_ea315a08_fk_licenses_id` (`license_id`),
  KEY `invoices_subscription_id_af8ef8c8_fk_subscriptions_id` (`subscription_id`),
  KEY `invoices_created_at_b6c839ad` (`created_at`),
  KEY `invoices_is_deleted_a811483e` (`is_deleted`),
  CONSTRAINT `invoices_company_id_88ec16f4_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `invoices_license_id_ea315a08_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`),
  CONSTRAINT `invoices_subscription_id_af8ef8c8_fk_subscriptions_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `license_activations`
--

DROP TABLE IF EXISTS `license_activations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license_activations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `installation_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `machine_fingerprint` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `hardware_specs` json NOT NULL,
  `os_info` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `activated_ip` char(39) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activated_at` datetime(6) NOT NULL,
  `last_heartbeat_at` datetime(6) NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `license_activations_license_id_8e687509_fk_licenses_id` (`license_id`),
  KEY `license_activations_created_at_cc98e991` (`created_at`),
  KEY `license_activations_is_deleted_e8b3d333` (`is_deleted`),
  KEY `license_activations_installation_id_2ea1efd4` (`installation_id`),
  CONSTRAINT `license_activations_license_id_8e687509_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `license_transactions`
--

DROP TABLE IF EXISTS `license_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license_transactions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `transaction_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `notes` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_id` bigint NOT NULL,
  `performed_by_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `license_transactions_license_id_f4cbf817_fk_licenses_id` (`license_id`),
  KEY `license_transactions_performed_by_id_8d8dde00_fk_platform_` (`performed_by_id`),
  KEY `license_transactions_created_at_7eebe024` (`created_at`),
  KEY `license_transactions_is_deleted_901020aa` (`is_deleted`),
  CONSTRAINT `license_transactions_license_id_f4cbf817_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`),
  CONSTRAINT `license_transactions_performed_by_id_8d8dde00_fk_platform_` FOREIGN KEY (`performed_by_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `license_validation_logs`
--

DROP TABLE IF EXISTS `license_validation_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license_validation_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `validation_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_ip` char(39) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `machine_fingerprint` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_valid` tinyint(1) NOT NULL,
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `timestamp` datetime(6) NOT NULL,
  `license_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `license_validation_logs_license_id_b9d57c03_fk_licenses_id` (`license_id`),
  KEY `license_validation_logs_timestamp_8bec8f21` (`timestamp`),
  CONSTRAINT `license_validation_logs_license_id_b9d57c03_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `licenses`
--

DROP TABLE IF EXISTS `licenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `licenses` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `license_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `license_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `max_users` int unsigned NOT NULL,
  `max_devices` int unsigned NOT NULL,
  `allowed_modules` json NOT NULL,
  `installation_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `machine_fingerprint_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `signature_algorithm` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `digital_signature` longtext COLLATE utf8mb4_unicode_ci,
  `issued_at` datetime(6) NOT NULL,
  `expires_at` datetime(6) DEFAULT NULL,
  `grace_period_days` int unsigned NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `company_id` bigint NOT NULL,
  `direct_distributor_id` bigint DEFAULT NULL,
  `parent_distributor_id` bigint DEFAULT NULL,
  `product_id` bigint NOT NULL,
  `subscription_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `license_key` (`license_key`),
  KEY `licenses_company_6bc15b_idx` (`company_id`,`status`),
  KEY `licenses_product_4f46b6_idx` (`product_id`,`status`),
  KEY `licenses_expires_ef6fe4_idx` (`expires_at`,`status`),
  KEY `licenses_direct_distributor_id_ac2c56e9_fk_companies_id` (`direct_distributor_id`),
  KEY `licenses_parent_distributor_id_1c2d287c_fk_companies_id` (`parent_distributor_id`),
  KEY `licenses_subscription_id_569ccd92_fk_subscriptions_id` (`subscription_id`),
  KEY `licenses_created_at_37586e6f` (`created_at`),
  KEY `licenses_is_deleted_39226cca` (`is_deleted`),
  KEY `licenses_installation_id_8c69fc46` (`installation_id`),
  KEY `licenses_expires_at_02a1e793` (`expires_at`),
  KEY `licenses_status_05bd2613` (`status`),
  CONSTRAINT `licenses_company_id_670721cb_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `licenses_direct_distributor_id_ac2c56e9_fk_companies_id` FOREIGN KEY (`direct_distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `licenses_parent_distributor_id_1c2d287c_fk_companies_id` FOREIGN KEY (`parent_distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `licenses_product_id_8f555b21_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `licenses_subscription_id_569ccd92_fk_subscriptions_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `licenses_chk_1` CHECK ((`max_users` >= 0)),
  CONSTRAINT `licenses_chk_2` CHECK ((`max_devices` >= 0)),
  CONSTRAINT `licenses_chk_3` CHECK ((`grace_period_days` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `notification_type` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_read` tinyint(1) NOT NULL,
  `read_at` datetime(6) DEFAULT NULL,
  `action_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `company_id` bigint DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `notifications_company_id_b46ea938_fk_companies_id` (`company_id`),
  KEY `notifications_user_id_468e288d_fk_platform_users_id` (`user_id`),
  KEY `notifications_created_at_878ec15c` (`created_at`),
  KEY `notifications_is_deleted_527f28f4` (`is_deleted`),
  KEY `notifications_is_read_27cb7368` (`is_read`),
  CONSTRAINT `notifications_company_id_b46ea938_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `notifications_user_id_468e288d_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `organization_levels`
--

DROP TABLE IF EXISTS `organization_levels`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `organization_levels` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `level_order` int unsigned NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `company_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `organization_levels_company_id_level_order_c023236e_uniq` (`company_id`,`level_order`),
  KEY `organization_levels_created_at_8dc3b919` (`created_at`),
  KEY `organization_levels_is_deleted_9adbca23` (`is_deleted`),
  CONSTRAINT `organization_levels_company_id_7743241b_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `organization_levels_chk_1` CHECK ((`level_order` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `organization_units`
--

DROP TABLE IF EXISTS `organization_units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `organization_units` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `company_id` bigint NOT NULL,
  `level_id` bigint NOT NULL,
  `manager_user_id` bigint DEFAULT NULL,
  `parent_unit_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `organization_units_company_id_code_9867b172_uniq` (`company_id`,`code`),
  KEY `organization_units_level_id_aeff55eb_fk_organization_levels_id` (`level_id`),
  KEY `organization_units_manager_user_id_7061624e_fk_platform_users_id` (`manager_user_id`),
  KEY `organization_units_parent_unit_id_7a741a46_fk_organizat` (`parent_unit_id`),
  KEY `organization_units_created_at_62e3c5fd` (`created_at`),
  KEY `organization_units_is_deleted_67260f86` (`is_deleted`),
  KEY `organization_units_name_3a895d5f` (`name`),
  KEY `organization_units_code_28f4ebce` (`code`),
  CONSTRAINT `organization_units_company_id_ed8df51b_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `organization_units_level_id_aeff55eb_fk_organization_levels_id` FOREIGN KEY (`level_id`) REFERENCES `organization_levels` (`id`),
  CONSTRAINT `organization_units_manager_user_id_7061624e_fk_platform_users_id` FOREIGN KEY (`manager_user_id`) REFERENCES `platform_users` (`id`),
  CONSTRAINT `organization_units_parent_unit_id_7a741a46_fk_organizat` FOREIGN KEY (`parent_unit_id`) REFERENCES `organization_units` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `transaction_reference` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gateway_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_method` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL,
  `verified_at` datetime(6) DEFAULT NULL,
  `company_id` bigint NOT NULL,
  `invoice_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `transaction_reference` (`transaction_reference`),
  KEY `payments_company_id_e842f161_fk_companies_id` (`company_id`),
  KEY `payments_invoice_id_09b5e2bf_fk_invoices_id` (`invoice_id`),
  KEY `payments_created_at_c267fff5` (`created_at`),
  KEY `payments_is_deleted_cdac0035` (`is_deleted`),
  CONSTRAINT `payments_company_id_e842f161_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `payments_invoice_id_09b5e2bf_fk_invoices_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `platform_users`
--

DROP TABLE IF EXISTS `platform_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `password` varchar(128) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_login` datetime(6) DEFAULT NULL,
  `is_superuser` tinyint(1) NOT NULL,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone_number` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_platform_admin` tinyint(1) NOT NULL,
  `is_company_admin` tinyint(1) NOT NULL,
  `platform_role` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `company_role` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `is_staff` tinyint(1) NOT NULL,
  `is_verified` tinyint(1) NOT NULL,
  `mfa_enabled` tinyint(1) NOT NULL,
  `mfa_secret` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `failed_login_attempts` int unsigned NOT NULL,
  `lockout_until` datetime(6) DEFAULT NULL,
  `last_login_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `company_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`),
  KEY `platform_us_email_33e0e9_idx` (`email`,`username`),
  KEY `platform_us_company_f33da6_idx` (`company_id`,`company_role`),
  CONSTRAINT `platform_users_company_id_b0759fe8_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `platform_users_chk_1` CHECK ((`failed_login_attempts` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `platform_users_groups`
--

DROP TABLE IF EXISTS `platform_users_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_users_groups` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `platformuser_id` bigint NOT NULL,
  `group_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `platform_users_groups_platformuser_id_group_id_b873efed_uniq` (`platformuser_id`,`group_id`),
  KEY `platform_users_groups_group_id_cc1e2805_fk_auth_group_id` (`group_id`),
  CONSTRAINT `platform_users_group_platformuser_id_57574b7e_fk_platform_` FOREIGN KEY (`platformuser_id`) REFERENCES `platform_users` (`id`),
  CONSTRAINT `platform_users_groups_group_id_cc1e2805_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `platform_users_user_permissions`
--

DROP TABLE IF EXISTS `platform_users_user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_users_user_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `platformuser_id` bigint NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `platform_users_user_perm_platformuser_id_permissi_c77850d0_uniq` (`platformuser_id`,`permission_id`),
  KEY `platform_users_user__permission_id_91f1dba2_fk_auth_perm` (`permission_id`),
  CONSTRAINT `platform_users_user__permission_id_91f1dba2_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `platform_users_user__platformuser_id_fd7cdec2_fk_platform_` FOREIGN KEY (`platformuser_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pricing_rules`
--

DROP TABLE IF EXISTS `pricing_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pricing_rules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `wholesale_price` decimal(12,2) NOT NULL,
  `distributor_price` decimal(12,2) NOT NULL,
  `sub_distributor_price` decimal(12,2) NOT NULL,
  `reseller_price` decimal(12,2) NOT NULL,
  `end_customer_price` decimal(12,2) NOT NULL,
  `min_selling_price` decimal(12,2) NOT NULL,
  `max_discount_percentage` decimal(5,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `pricing_rules_product_id_d3b876ef_fk_products_id` (`product_id`),
  KEY `pricing_rules_created_at_f032af48` (`created_at`),
  KEY `pricing_rules_is_deleted_f15d4ed6` (`is_deleted`),
  CONSTRAINT `pricing_rules_product_id_d3b876ef_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `product_allocations`
--

DROP TABLE IF EXISTS `product_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_allocations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `allocated_licenses_quota` int unsigned NOT NULL,
  `used_licenses_count` int unsigned NOT NULL,
  `allowed_modules` json NOT NULL,
  `can_redistribute` tinyint(1) NOT NULL,
  `custom_wholesale_price` decimal(12,2) DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `allocator_company_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `recipient_company_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `product_allocations_allocator_company_id_rec_68d98efc_uniq` (`allocator_company_id`,`recipient_company_id`,`product_id`),
  KEY `product_allocations_product_id_c83474d3_fk_products_id` (`product_id`),
  KEY `product_allocations_recipient_company_id_72c92672_fk_companies` (`recipient_company_id`),
  KEY `product_allocations_created_at_3772de86` (`created_at`),
  KEY `product_allocations_is_deleted_ebe607d1` (`is_deleted`),
  CONSTRAINT `product_allocations_allocator_company_id_ed9e6ea3_fk_companies` FOREIGN KEY (`allocator_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `product_allocations_product_id_c83474d3_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `product_allocations_recipient_company_id_72c92672_fk_companies` FOREIGN KEY (`recipient_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `product_allocations_chk_1` CHECK ((`allocated_licenses_quota` >= 0)),
  CONSTRAINT `product_allocations_chk_2` CHECK ((`used_licenses_count` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `product_modules`
--

DROP TABLE IF EXISTS `product_modules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_modules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_core` tinyint(1) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `product_modules_product_id_code_399cd20c_uniq` (`product_id`,`code`),
  KEY `product_modules_created_at_ce450973` (`created_at`),
  KEY `product_modules_is_deleted_35bd119b` (`is_deleted`),
  KEY `product_modules_code_42d7aebb` (`code`),
  CONSTRAINT `product_modules_product_id_bf1c0cfd_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `version` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `code` (`code`),
  KEY `products_created_at_30e3e54b` (`created_at`),
  KEY `products_is_deleted_4362abbb` (`is_deleted`),
  KEY `products_category_ed47a042` (`category`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `subscription_plans`
--

DROP TABLE IF EXISTS `subscription_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscription_plans` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `billing_cycle` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `base_price` decimal(12,2) NOT NULL,
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_limit` int unsigned NOT NULL,
  `device_limit` int unsigned NOT NULL,
  `storage_limit_gb` int unsigned NOT NULL,
  `grace_period_days` int unsigned NOT NULL,
  `features` json NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `subscription_plans_product_id_aec50524_fk_products_id` (`product_id`),
  KEY `subscription_plans_created_at_19321389` (`created_at`),
  KEY `subscription_plans_is_deleted_22acb449` (`is_deleted`),
  CONSTRAINT `subscription_plans_product_id_aec50524_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `subscription_plans_chk_1` CHECK ((`user_limit` >= 0)),
  CONSTRAINT `subscription_plans_chk_2` CHECK ((`device_limit` >= 0)),
  CONSTRAINT `subscription_plans_chk_3` CHECK ((`storage_limit_gb` >= 0)),
  CONSTRAINT `subscription_plans_chk_4` CHECK ((`grace_period_days` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `subscriptions`
--

DROP TABLE IF EXISTS `subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscriptions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `start_date` datetime(6) NOT NULL,
  `end_date` datetime(6) DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `auto_renew` tinyint(1) NOT NULL,
  `company_id` bigint NOT NULL,
  `plan_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `subscriptions_company_id_1c26754c_fk_companies_id` (`company_id`),
  KEY `subscriptions_plan_id_b857580e_fk_subscription_plans_id` (`plan_id`),
  KEY `subscriptions_created_at_8af79295` (`created_at`),
  KEY `subscriptions_is_deleted_95467579` (`is_deleted`),
  CONSTRAINT `subscriptions_company_id_1c26754c_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `subscriptions_plan_id_b857580e_fk_subscription_plans_id` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_permissions`
--

DROP TABLE IF EXISTS `tenant_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_role_permissions`
--

DROP TABLE IF EXISTS `tenant_role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_role_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `permission_id` bigint NOT NULL,
  `role_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tenant_role_permissions_role_id_permission_id_905f9164_uniq` (`role_id`,`permission_id`),
  KEY `tenant_role_permissi_permission_id_60aeb91c_fk_tenant_pe` (`permission_id`),
  CONSTRAINT `tenant_role_permissi_permission_id_60aeb91c_fk_tenant_pe` FOREIGN KEY (`permission_id`) REFERENCES `tenant_permissions` (`id`),
  CONSTRAINT `tenant_role_permissions_role_id_a5c291bd_fk_tenant_roles_id` FOREIGN KEY (`role_id`) REFERENCES `tenant_roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_roles`
--

DROP TABLE IF EXISTS `tenant_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_system` tinyint(1) NOT NULL,
  `company_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `tenant_roles_company_id_code_570fa822_uniq` (`company_id`,`code`),
  KEY `tenant_roles_created_at_6dfff14c` (`created_at`),
  KEY `tenant_roles_is_deleted_ffa94e65` (`is_deleted`),
  KEY `tenant_roles_code_0e5a2e54` (`code`),
  CONSTRAINT `tenant_roles_company_id_b639a8ec_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_user_roles`
--

DROP TABLE IF EXISTS `tenant_user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_user_roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `role_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `tenant_user_roles_user_id_role_id_d9ff5f4d_uniq` (`user_id`,`role_id`),
  KEY `tenant_user_roles_role_id_bce0e339_fk_tenant_roles_id` (`role_id`),
  KEY `tenant_user_roles_created_at_932b62dd` (`created_at`),
  KEY `tenant_user_roles_is_deleted_41db120d` (`is_deleted`),
  CONSTRAINT `tenant_user_roles_role_id_bce0e339_fk_tenant_roles_id` FOREIGN KEY (`role_id`) REFERENCES `tenant_roles` (`id`),
  CONSTRAINT `tenant_user_roles_user_id_9df6d0b5_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `token_blacklist_blacklistedtoken`
--

DROP TABLE IF EXISTS `token_blacklist_blacklistedtoken`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `token_blacklist_blacklistedtoken` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `blacklisted_at` datetime(6) NOT NULL,
  `token_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_id` (`token_id`),
  CONSTRAINT `token_blacklist_blacklistedtoken_token_id_3cc7fe56_fk` FOREIGN KEY (`token_id`) REFERENCES `token_blacklist_outstandingtoken` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `token_blacklist_outstandingtoken`
--

DROP TABLE IF EXISTS `token_blacklist_outstandingtoken`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `token_blacklist_outstandingtoken` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `token` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `expires_at` datetime(6) NOT NULL,
  `user_id` bigint DEFAULT NULL,
  `jti` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_uniq` (`jti`),
  KEY `token_blacklist_outs_user_id_83bc629a_fk_platform_` (`user_id`),
  CONSTRAINT `token_blacklist_outs_user_id_83bc629a_fk_platform_` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-19 17:30:17
-- MySQL dump 10.13  Distrib 8.0.19, for Win64 (x86_64)
--
-- Host: localhost    Database: test_globsuite
-- ------------------------------------------------------
-- Server version	8.0.19

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `action` varchar(100) NOT NULL,
  `resource_type` varchar(100) NOT NULL,
  `resource_id` varchar(100) DEFAULT NULL,
  `ip_address` char(39) DEFAULT NULL,
  `user_agent` varchar(500) DEFAULT NULL,
  `changes_snapshot` json NOT NULL,
  `timestamp` datetime(6) NOT NULL,
  `company_id` bigint DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `audit_logs_company_id_b40e41da_fk_companies_id` (`company_id`),
  KEY `audit_logs_user_id_752b0e2b_fk_platform_users_id` (`user_id`),
  KEY `audit_logs_action_327a0be3` (`action`),
  KEY `audit_logs_resource_type_15664bb7` (`resource_type`),
  KEY `audit_logs_timestamp_f7429021` (`timestamp`),
  CONSTRAINT `audit_logs_company_id_b40e41da_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `audit_logs_user_id_752b0e2b_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `auth_group`
--

DROP TABLE IF EXISTS `auth_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `auth_group_permissions`
--

DROP TABLE IF EXISTS `auth_group_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (`group_id`,`permission_id`),
  KEY `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `auth_permission`
--

DROP TABLE IF EXISTS `auth_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_permission` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `content_type_id` int NOT NULL,
  `codename` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_permission_content_type_id_codename_01ab375a_uniq` (`content_type_id`,`codename`),
  CONSTRAINT `auth_permission_content_type_id_2f476e4b_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=141 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `commission_rules`
--

DROP TABLE IF EXISTS `commission_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `commission_rules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `commission_percentage` decimal(5,2) NOT NULL,
  `fixed_commission_amount` decimal(12,2) NOT NULL,
  `renewal_commission_percentage` decimal(5,2) NOT NULL,
  `distributor_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `commission_rules_distributor_id_product_id_fd30ff27_uniq` (`distributor_id`,`product_id`),
  KEY `commission_rules_product_id_d47fe3eb_fk_products_id` (`product_id`),
  KEY `commission_rules_created_at_4870d206` (`created_at`),
  KEY `commission_rules_is_deleted_e7bab023` (`is_deleted`),
  CONSTRAINT `commission_rules_distributor_id_4c375874_fk_companies_id` FOREIGN KEY (`distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `commission_rules_product_id_d47fe3eb_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `commission_transactions`
--

DROP TABLE IF EXISTS `commission_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `commission_transactions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `status` varchar(20) NOT NULL,
  `settled_at` datetime(6) DEFAULT NULL,
  `distributor_id` bigint NOT NULL,
  `invoice_id` bigint NOT NULL,
  `source_company_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `commission_transactions_distributor_id_61d2b7d0_fk_companies_id` (`distributor_id`),
  KEY `commission_transactions_invoice_id_c7dc2dfa_fk_invoices_id` (`invoice_id`),
  KEY `commission_transacti_source_company_id_c22bb459_fk_companies` (`source_company_id`),
  KEY `commission_transactions_created_at_e50d658f` (`created_at`),
  KEY `commission_transactions_is_deleted_14e4b444` (`is_deleted`),
  CONSTRAINT `commission_transacti_source_company_id_c22bb459_fk_companies` FOREIGN KEY (`source_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `commission_transactions_distributor_id_61d2b7d0_fk_companies_id` FOREIGN KEY (`distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `commission_transactions_invoice_id_c7dc2dfa_fk_invoices_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `companies`
--

DROP TABLE IF EXISTS `companies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `companies` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(255) NOT NULL,
  `registration_number` varchar(100) NOT NULL,
  `tax_id` varchar(100) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `business_email` varchar(254) NOT NULL,
  `phone_number` varchar(50) NOT NULL,
  `country` varchar(100) NOT NULL,
  `state` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL,
  `address` longtext NOT NULL,
  `postal_code` varchar(20) NOT NULL,
  `industry` varchar(100) NOT NULL,
  `status` varchar(20) NOT NULL,
  `distribution_level` int unsigned NOT NULL,
  `max_sub_distributor_limit` int unsigned NOT NULL,
  `max_customer_limit` int unsigned NOT NULL,
  `discount_limit_percentage` decimal(5,2) NOT NULL,
  `hierarchy_path` varchar(500) NOT NULL,
  `company_type_id` bigint NOT NULL,
  `parent_company_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `registration_number` (`registration_number`),
  KEY `companies_company_type_id_449e6f7b_fk_company_types_id` (`company_type_id`),
  KEY `companies_status_eaa2cb_idx` (`status`,`company_type_id`),
  KEY `companies_parent__a7e152_idx` (`parent_company_id`,`status`),
  KEY `companies_hierarc_598dff_idx` (`hierarchy_path`),
  KEY `companies_created_at_16e8884f` (`created_at`),
  KEY `companies_is_deleted_bf5f0bdc` (`is_deleted`),
  KEY `companies_name_2cc40419` (`name`),
  KEY `companies_business_email_8ee4e6db` (`business_email`),
  KEY `companies_country_8a50f3ad` (`country`),
  KEY `companies_status_daa4b99a` (`status`),
  KEY `companies_hierarchy_path_9a471a0b` (`hierarchy_path`),
  CONSTRAINT `companies_company_type_id_449e6f7b_fk_company_types_id` FOREIGN KEY (`company_type_id`) REFERENCES `company_types` (`id`),
  CONSTRAINT `companies_parent_company_id_7949ee4d_fk_companies_id` FOREIGN KEY (`parent_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `companies_chk_1` CHECK ((`distribution_level` >= 0)),
  CONSTRAINT `companies_chk_2` CHECK ((`max_sub_distributor_limit` >= 0)),
  CONSTRAINT `companies_chk_3` CHECK ((`max_customer_limit` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=124 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `company_registrations`
--

DROP TABLE IF EXISTS `company_registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_registrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `company_name` varchar(255) NOT NULL,
  `registration_number` varchar(100) NOT NULL,
  `website` varchar(200) DEFAULT NULL,
  `country` varchar(100) NOT NULL,
  `state` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL,
  `address` longtext NOT NULL,
  `industry` varchar(100) NOT NULL,
  `contact_person` varchar(150) NOT NULL,
  `business_email` varchar(254) NOT NULL,
  `mobile_number` varchar(50) NOT NULL,
  `requested_products` json NOT NULL,
  `terms_accepted` tinyint(1) NOT NULL,
  `status` varchar(20) NOT NULL,
  `reviewed_at` datetime(6) DEFAULT NULL,
  `review_notes` longtext NOT NULL,
  `company_type_id` bigint NOT NULL,
  `created_company_id` bigint DEFAULT NULL,
  `parent_distributor_id` bigint DEFAULT NULL,
  `reviewed_by_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `created_company_id` (`created_company_id`),
  KEY `company_registration_company_type_id_846f5f48_fk_company_t` (`company_type_id`),
  KEY `company_registration_parent_distributor_i_18092d27_fk_companies` (`parent_distributor_id`),
  KEY `company_registration_reviewed_by_id_ca960187_fk_platform_` (`reviewed_by_id`),
  KEY `company_registrations_created_at_c091e4d2` (`created_at`),
  KEY `company_registrations_is_deleted_57885bc1` (`is_deleted`),
  CONSTRAINT `company_registration_company_type_id_846f5f48_fk_company_t` FOREIGN KEY (`company_type_id`) REFERENCES `company_types` (`id`),
  CONSTRAINT `company_registration_created_company_id_a30a7e5b_fk_companies` FOREIGN KEY (`created_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `company_registration_parent_distributor_i_18092d27_fk_companies` FOREIGN KEY (`parent_distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `company_registration_reviewed_by_id_ca960187_fk_platform_` FOREIGN KEY (`reviewed_by_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `company_types`
--

DROP TABLE IF EXISTS `company_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_types` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `can_distribute` tinyint(1) NOT NULL,
  `max_downstream_depth` int unsigned DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  CONSTRAINT `company_types_chk_1` CHECK ((`max_downstream_depth` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=121 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `distribution_territories`
--

DROP TABLE IF EXISTS `distribution_territories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `distribution_territories` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `country` varchar(100) NOT NULL,
  `region` varchar(100) NOT NULL,
  `is_exclusive` tinyint(1) NOT NULL,
  `distributor_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `distribution_territories_distributor_id_bd2ec830_fk_companies_id` (`distributor_id`),
  KEY `distribution_territories_created_at_368450d9` (`created_at`),
  KEY `distribution_territories_is_deleted_fee540fc` (`is_deleted`),
  CONSTRAINT `distribution_territories_distributor_id_bd2ec830_fk_companies_id` FOREIGN KEY (`distributor_id`) REFERENCES `companies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_admin_log`
--

DROP TABLE IF EXISTS `django_admin_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_admin_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action_time` datetime(6) NOT NULL,
  `object_id` longtext,
  `object_repr` varchar(200) NOT NULL,
  `action_flag` smallint unsigned NOT NULL,
  `change_message` longtext NOT NULL,
  `content_type_id` int DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (`content_type_id`),
  KEY `django_admin_log_user_id_c564eba6_fk_platform_users_id` (`user_id`),
  CONSTRAINT `django_admin_log_content_type_id_c4bce8eb_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`),
  CONSTRAINT `django_admin_log_user_id_c564eba6_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`),
  CONSTRAINT `django_admin_log_chk_1` CHECK ((`action_flag` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_content_type`
--

DROP TABLE IF EXISTS `django_content_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_content_type` (
  `id` int NOT NULL AUTO_INCREMENT,
  `app_label` varchar(100) NOT NULL,
  `model` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `django_content_type_app_label_model_76bd3d3b_uniq` (`app_label`,`model`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_migrations`
--

DROP TABLE IF EXISTS `django_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_migrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `app` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `applied` datetime(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `django_session`
--

DROP TABLE IF EXISTS `django_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_session` (
  `session_key` varchar(40) NOT NULL,
  `session_data` longtext NOT NULL,
  `expire_date` datetime(6) NOT NULL,
  PRIMARY KEY (`session_key`),
  KEY `django_session_expire_date_a5c62663` (`expire_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `employee_code` varchar(50) NOT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `email` varchar(254) NOT NULL,
  `phone` varchar(50) NOT NULL,
  `job_title` varchar(100) NOT NULL,
  `department` varchar(100) NOT NULL,
  `date_of_joining` date NOT NULL,
  `status` varchar(20) NOT NULL,
  `company_id` bigint NOT NULL,
  `unit_id` bigint DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `employees_company_id_employee_code_4f2a5b5d_uniq` (`company_id`,`employee_code`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `employees_unit_id_00f9e0c5_fk_organization_units_id` (`unit_id`),
  KEY `employees_created_at_4657ac82` (`created_at`),
  KEY `employees_is_deleted_1d6e26e1` (`is_deleted`),
  KEY `employees_employee_code_fb7b3924` (`employee_code`),
  CONSTRAINT `employees_company_id_1ba761ad_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `employees_unit_id_00f9e0c5_fk_organization_units_id` FOREIGN KEY (`unit_id`) REFERENCES `organization_units` (`id`),
  CONSTRAINT `employees_user_id_c7f7a3f4_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `invoice_number` varchar(50) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  `tax_percentage` decimal(5,2) NOT NULL,
  `tax_amount` decimal(12,2) NOT NULL,
  `discount_amount` decimal(12,2) NOT NULL,
  `total_amount` decimal(12,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `status` varchar(20) NOT NULL,
  `issue_date` date NOT NULL,
  `due_date` date NOT NULL,
  `paid_date` date DEFAULT NULL,
  `line_items` json NOT NULL,
  `company_id` bigint NOT NULL,
  `license_id` bigint DEFAULT NULL,
  `subscription_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `invoice_number` (`invoice_number`),
  KEY `invoices_company_id_88ec16f4_fk_companies_id` (`company_id`),
  KEY `invoices_license_id_ea315a08_fk_licenses_id` (`license_id`),
  KEY `invoices_subscription_id_af8ef8c8_fk_subscriptions_id` (`subscription_id`),
  KEY `invoices_created_at_b6c839ad` (`created_at`),
  KEY `invoices_is_deleted_a811483e` (`is_deleted`),
  CONSTRAINT `invoices_company_id_88ec16f4_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `invoices_license_id_ea315a08_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`),
  CONSTRAINT `invoices_subscription_id_af8ef8c8_fk_subscriptions_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `license_activations`
--

DROP TABLE IF EXISTS `license_activations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license_activations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `installation_id` varchar(255) NOT NULL,
  `machine_fingerprint` longtext NOT NULL,
  `hardware_specs` json NOT NULL,
  `os_info` varchar(255) NOT NULL,
  `activated_ip` char(39) DEFAULT NULL,
  `activated_at` datetime(6) NOT NULL,
  `last_heartbeat_at` datetime(6) NOT NULL,
  `status` varchar(20) NOT NULL,
  `license_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `license_activations_license_id_8e687509_fk_licenses_id` (`license_id`),
  KEY `license_activations_created_at_cc98e991` (`created_at`),
  KEY `license_activations_is_deleted_e8b3d333` (`is_deleted`),
  KEY `license_activations_installation_id_2ea1efd4` (`installation_id`),
  CONSTRAINT `license_activations_license_id_8e687509_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `license_transactions`
--

DROP TABLE IF EXISTS `license_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license_transactions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `transaction_type` varchar(20) NOT NULL,
  `notes` longtext NOT NULL,
  `license_id` bigint NOT NULL,
  `performed_by_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `license_transactions_license_id_f4cbf817_fk_licenses_id` (`license_id`),
  KEY `license_transactions_performed_by_id_8d8dde00_fk_platform_` (`performed_by_id`),
  KEY `license_transactions_created_at_7eebe024` (`created_at`),
  KEY `license_transactions_is_deleted_901020aa` (`is_deleted`),
  CONSTRAINT `license_transactions_license_id_f4cbf817_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`),
  CONSTRAINT `license_transactions_performed_by_id_8d8dde00_fk_platform_` FOREIGN KEY (`performed_by_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `license_validation_logs`
--

DROP TABLE IF EXISTS `license_validation_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license_validation_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `validation_type` varchar(30) NOT NULL,
  `request_ip` char(39) DEFAULT NULL,
  `machine_fingerprint` varchar(255) DEFAULT NULL,
  `is_valid` tinyint(1) NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `timestamp` datetime(6) NOT NULL,
  `license_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `license_validation_logs_license_id_b9d57c03_fk_licenses_id` (`license_id`),
  KEY `license_validation_logs_timestamp_8bec8f21` (`timestamp`),
  CONSTRAINT `license_validation_logs_license_id_b9d57c03_fk_licenses_id` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `licenses`
--

DROP TABLE IF EXISTS `licenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `licenses` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `license_key` varchar(100) NOT NULL,
  `license_type` varchar(20) NOT NULL,
  `max_users` int unsigned NOT NULL,
  `max_devices` int unsigned NOT NULL,
  `allowed_modules` json NOT NULL,
  `installation_id` varchar(255) DEFAULT NULL,
  `machine_fingerprint_hash` varchar(255) DEFAULT NULL,
  `signature_algorithm` varchar(50) NOT NULL,
  `digital_signature` longtext,
  `issued_at` datetime(6) NOT NULL,
  `expires_at` datetime(6) DEFAULT NULL,
  `grace_period_days` int unsigned NOT NULL,
  `status` varchar(20) NOT NULL,
  `company_id` bigint NOT NULL,
  `direct_distributor_id` bigint DEFAULT NULL,
  `parent_distributor_id` bigint DEFAULT NULL,
  `product_id` bigint NOT NULL,
  `subscription_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `license_key` (`license_key`),
  KEY `licenses_company_6bc15b_idx` (`company_id`,`status`),
  KEY `licenses_product_4f46b6_idx` (`product_id`,`status`),
  KEY `licenses_expires_ef6fe4_idx` (`expires_at`,`status`),
  KEY `licenses_direct_distributor_id_ac2c56e9_fk_companies_id` (`direct_distributor_id`),
  KEY `licenses_parent_distributor_id_1c2d287c_fk_companies_id` (`parent_distributor_id`),
  KEY `licenses_subscription_id_569ccd92_fk_subscriptions_id` (`subscription_id`),
  KEY `licenses_created_at_37586e6f` (`created_at`),
  KEY `licenses_is_deleted_39226cca` (`is_deleted`),
  KEY `licenses_installation_id_8c69fc46` (`installation_id`),
  KEY `licenses_expires_at_02a1e793` (`expires_at`),
  KEY `licenses_status_05bd2613` (`status`),
  CONSTRAINT `licenses_company_id_670721cb_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `licenses_direct_distributor_id_ac2c56e9_fk_companies_id` FOREIGN KEY (`direct_distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `licenses_parent_distributor_id_1c2d287c_fk_companies_id` FOREIGN KEY (`parent_distributor_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `licenses_product_id_8f555b21_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `licenses_subscription_id_569ccd92_fk_subscriptions_id` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions` (`id`),
  CONSTRAINT `licenses_chk_1` CHECK ((`max_users` >= 0)),
  CONSTRAINT `licenses_chk_2` CHECK ((`max_devices` >= 0)),
  CONSTRAINT `licenses_chk_3` CHECK ((`grace_period_days` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=43 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` longtext NOT NULL,
  `notification_type` varchar(30) NOT NULL,
  `is_read` tinyint(1) NOT NULL,
  `read_at` datetime(6) DEFAULT NULL,
  `action_url` varchar(500) DEFAULT NULL,
  `company_id` bigint DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `notifications_company_id_b46ea938_fk_companies_id` (`company_id`),
  KEY `notifications_user_id_468e288d_fk_platform_users_id` (`user_id`),
  KEY `notifications_created_at_878ec15c` (`created_at`),
  KEY `notifications_is_deleted_527f28f4` (`is_deleted`),
  KEY `notifications_is_read_27cb7368` (`is_read`),
  CONSTRAINT `notifications_company_id_b46ea938_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `notifications_user_id_468e288d_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `organization_levels`
--

DROP TABLE IF EXISTS `organization_levels`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `organization_levels` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `level_order` int unsigned NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` longtext NOT NULL,
  `company_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `organization_levels_company_id_level_order_c023236e_uniq` (`company_id`,`level_order`),
  KEY `organization_levels_created_at_8dc3b919` (`created_at`),
  KEY `organization_levels_is_deleted_9adbca23` (`is_deleted`),
  CONSTRAINT `organization_levels_company_id_7743241b_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `organization_levels_chk_1` CHECK ((`level_order` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `organization_units`
--

DROP TABLE IF EXISTS `organization_units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `organization_units` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(255) NOT NULL,
  `code` varchar(50) NOT NULL,
  `company_id` bigint NOT NULL,
  `level_id` bigint NOT NULL,
  `manager_user_id` bigint DEFAULT NULL,
  `parent_unit_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `organization_units_company_id_code_9867b172_uniq` (`company_id`,`code`),
  KEY `organization_units_level_id_aeff55eb_fk_organization_levels_id` (`level_id`),
  KEY `organization_units_manager_user_id_7061624e_fk_platform_users_id` (`manager_user_id`),
  KEY `organization_units_parent_unit_id_7a741a46_fk_organizat` (`parent_unit_id`),
  KEY `organization_units_created_at_62e3c5fd` (`created_at`),
  KEY `organization_units_is_deleted_67260f86` (`is_deleted`),
  KEY `organization_units_name_3a895d5f` (`name`),
  KEY `organization_units_code_28f4ebce` (`code`),
  CONSTRAINT `organization_units_company_id_ed8df51b_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `organization_units_level_id_aeff55eb_fk_organization_levels_id` FOREIGN KEY (`level_id`) REFERENCES `organization_levels` (`id`),
  CONSTRAINT `organization_units_manager_user_id_7061624e_fk_platform_users_id` FOREIGN KEY (`manager_user_id`) REFERENCES `platform_users` (`id`),
  CONSTRAINT `organization_units_parent_unit_id_7a741a46_fk_organizat` FOREIGN KEY (`parent_unit_id`) REFERENCES `organization_units` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `transaction_reference` varchar(150) NOT NULL,
  `gateway_name` varchar(50) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `payment_method` varchar(50) NOT NULL,
  `status` varchar(25) NOT NULL,
  `verified_at` datetime(6) DEFAULT NULL,
  `company_id` bigint NOT NULL,
  `invoice_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `transaction_reference` (`transaction_reference`),
  KEY `payments_company_id_e842f161_fk_companies_id` (`company_id`),
  KEY `payments_invoice_id_09b5e2bf_fk_invoices_id` (`invoice_id`),
  KEY `payments_created_at_c267fff5` (`created_at`),
  KEY `payments_is_deleted_cdac0035` (`is_deleted`),
  CONSTRAINT `payments_company_id_e842f161_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `payments_invoice_id_09b5e2bf_fk_invoices_id` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `platform_users`
--

DROP TABLE IF EXISTS `platform_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `password` varchar(128) NOT NULL,
  `last_login` datetime(6) DEFAULT NULL,
  `is_superuser` tinyint(1) NOT NULL,
  `uuid` char(32) NOT NULL,
  `email` varchar(254) NOT NULL,
  `username` varchar(150) NOT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `phone_number` varchar(50) DEFAULT NULL,
  `is_platform_admin` tinyint(1) NOT NULL,
  `is_company_admin` tinyint(1) NOT NULL,
  `platform_role` varchar(50) DEFAULT NULL,
  `company_role` varchar(50) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `is_staff` tinyint(1) NOT NULL,
  `is_verified` tinyint(1) NOT NULL,
  `mfa_enabled` tinyint(1) NOT NULL,
  `mfa_secret` varchar(255) DEFAULT NULL,
  `failed_login_attempts` int unsigned NOT NULL,
  `lockout_until` datetime(6) DEFAULT NULL,
  `last_login_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `company_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`),
  KEY `platform_us_email_33e0e9_idx` (`email`,`username`),
  KEY `platform_us_company_f33da6_idx` (`company_id`,`company_role`),
  CONSTRAINT `platform_users_company_id_b0759fe8_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `platform_users_chk_1` CHECK ((`failed_login_attempts` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=82 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `platform_users_groups`
--

DROP TABLE IF EXISTS `platform_users_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_users_groups` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `platformuser_id` bigint NOT NULL,
  `group_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `platform_users_groups_platformuser_id_group_id_b873efed_uniq` (`platformuser_id`,`group_id`),
  KEY `platform_users_groups_group_id_cc1e2805_fk_auth_group_id` (`group_id`),
  CONSTRAINT `platform_users_group_platformuser_id_57574b7e_fk_platform_` FOREIGN KEY (`platformuser_id`) REFERENCES `platform_users` (`id`),
  CONSTRAINT `platform_users_groups_group_id_cc1e2805_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `platform_users_user_permissions`
--

DROP TABLE IF EXISTS `platform_users_user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_users_user_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `platformuser_id` bigint NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `platform_users_user_perm_platformuser_id_permissi_c77850d0_uniq` (`platformuser_id`,`permission_id`),
  KEY `platform_users_user__permission_id_91f1dba2_fk_auth_perm` (`permission_id`),
  CONSTRAINT `platform_users_user__permission_id_91f1dba2_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `platform_users_user__platformuser_id_fd7cdec2_fk_platform_` FOREIGN KEY (`platformuser_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pricing_rules`
--

DROP TABLE IF EXISTS `pricing_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pricing_rules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `wholesale_price` decimal(12,2) NOT NULL,
  `distributor_price` decimal(12,2) NOT NULL,
  `sub_distributor_price` decimal(12,2) NOT NULL,
  `reseller_price` decimal(12,2) NOT NULL,
  `end_customer_price` decimal(12,2) NOT NULL,
  `min_selling_price` decimal(12,2) NOT NULL,
  `max_discount_percentage` decimal(5,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `pricing_rules_product_id_d3b876ef_fk_products_id` (`product_id`),
  KEY `pricing_rules_created_at_f032af48` (`created_at`),
  KEY `pricing_rules_is_deleted_f15d4ed6` (`is_deleted`),
  CONSTRAINT `pricing_rules_product_id_d3b876ef_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `product_allocations`
--

DROP TABLE IF EXISTS `product_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_allocations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `allocated_licenses_quota` int unsigned NOT NULL,
  `used_licenses_count` int unsigned NOT NULL,
  `allowed_modules` json NOT NULL,
  `can_redistribute` tinyint(1) NOT NULL,
  `custom_wholesale_price` decimal(12,2) DEFAULT NULL,
  `status` varchar(20) NOT NULL,
  `allocator_company_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `recipient_company_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `product_allocations_allocator_company_id_rec_68d98efc_uniq` (`allocator_company_id`,`recipient_company_id`,`product_id`),
  KEY `product_allocations_product_id_c83474d3_fk_products_id` (`product_id`),
  KEY `product_allocations_recipient_company_id_72c92672_fk_companies` (`recipient_company_id`),
  KEY `product_allocations_created_at_3772de86` (`created_at`),
  KEY `product_allocations_is_deleted_ebe607d1` (`is_deleted`),
  CONSTRAINT `product_allocations_allocator_company_id_ed9e6ea3_fk_companies` FOREIGN KEY (`allocator_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `product_allocations_product_id_c83474d3_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `product_allocations_recipient_company_id_72c92672_fk_companies` FOREIGN KEY (`recipient_company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `product_allocations_chk_1` CHECK ((`allocated_licenses_quota` >= 0)),
  CONSTRAINT `product_allocations_chk_2` CHECK ((`used_licenses_count` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=43 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `product_modules`
--

DROP TABLE IF EXISTS `product_modules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_modules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` longtext NOT NULL,
  `is_core` tinyint(1) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `product_modules_product_id_code_399cd20c_uniq` (`product_id`,`code`),
  KEY `product_modules_created_at_ce450973` (`created_at`),
  KEY `product_modules_is_deleted_35bd119b` (`is_deleted`),
  KEY `product_modules_code_42d7aebb` (`code`),
  CONSTRAINT `product_modules_product_id_bf1c0cfd_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=421 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `category` varchar(100) NOT NULL,
  `description` longtext NOT NULL,
  `version` varchar(50) NOT NULL,
  `icon_name` varchar(50) NOT NULL,
  `status` varchar(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `code` (`code`),
  KEY `products_created_at_30e3e54b` (`created_at`),
  KEY `products_is_deleted_4362abbb` (`is_deleted`),
  KEY `products_category_ed47a042` (`category`)
) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `subscription_plans`
--

DROP TABLE IF EXISTS `subscription_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscription_plans` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(100) NOT NULL,
  `billing_cycle` varchar(20) NOT NULL,
  `base_price` decimal(12,2) NOT NULL,
  `currency` varchar(3) NOT NULL,
  `user_limit` int unsigned NOT NULL,
  `device_limit` int unsigned NOT NULL,
  `storage_limit_gb` int unsigned NOT NULL,
  `grace_period_days` int unsigned NOT NULL,
  `features` json NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `product_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `subscription_plans_product_id_aec50524_fk_products_id` (`product_id`),
  KEY `subscription_plans_created_at_19321389` (`created_at`),
  KEY `subscription_plans_is_deleted_22acb449` (`is_deleted`),
  CONSTRAINT `subscription_plans_product_id_aec50524_fk_products_id` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `subscription_plans_chk_1` CHECK ((`user_limit` >= 0)),
  CONSTRAINT `subscription_plans_chk_2` CHECK ((`device_limit` >= 0)),
  CONSTRAINT `subscription_plans_chk_3` CHECK ((`storage_limit_gb` >= 0)),
  CONSTRAINT `subscription_plans_chk_4` CHECK ((`grace_period_days` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `subscriptions`
--

DROP TABLE IF EXISTS `subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscriptions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `start_date` datetime(6) NOT NULL,
  `end_date` datetime(6) DEFAULT NULL,
  `status` varchar(20) NOT NULL,
  `auto_renew` tinyint(1) NOT NULL,
  `company_id` bigint NOT NULL,
  `plan_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  KEY `subscriptions_company_id_1c26754c_fk_companies_id` (`company_id`),
  KEY `subscriptions_plan_id_b857580e_fk_subscription_plans_id` (`plan_id`),
  KEY `subscriptions_created_at_8af79295` (`created_at`),
  KEY `subscriptions_is_deleted_95467579` (`is_deleted`),
  CONSTRAINT `subscriptions_company_id_1c26754c_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`),
  CONSTRAINT `subscriptions_plan_id_b857580e_fk_subscription_plans_id` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_permissions`
--

DROP TABLE IF EXISTS `tenant_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `code` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `category` varchar(100) NOT NULL,
  `description` longtext NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=201 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_role_permissions`
--

DROP TABLE IF EXISTS `tenant_role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_role_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `permission_id` bigint NOT NULL,
  `role_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tenant_role_permissions_role_id_permission_id_905f9164_uniq` (`role_id`,`permission_id`),
  KEY `tenant_role_permissi_permission_id_60aeb91c_fk_tenant_pe` (`permission_id`),
  CONSTRAINT `tenant_role_permissi_permission_id_60aeb91c_fk_tenant_pe` FOREIGN KEY (`permission_id`) REFERENCES `tenant_permissions` (`id`),
  CONSTRAINT `tenant_role_permissions_role_id_a5c291bd_fk_tenant_roles_id` FOREIGN KEY (`role_id`) REFERENCES `tenant_roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_roles`
--

DROP TABLE IF EXISTS `tenant_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `name` varchar(100) NOT NULL,
  `code` varchar(50) NOT NULL,
  `description` longtext NOT NULL,
  `is_system` tinyint(1) NOT NULL,
  `company_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `tenant_roles_company_id_code_570fa822_uniq` (`company_id`,`code`),
  KEY `tenant_roles_created_at_6dfff14c` (`created_at`),
  KEY `tenant_roles_is_deleted_ffa94e65` (`is_deleted`),
  KEY `tenant_roles_code_0e5a2e54` (`code`),
  CONSTRAINT `tenant_roles_company_id_b639a8ec_fk_companies_id` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tenant_user_roles`
--

DROP TABLE IF EXISTS `tenant_user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenant_user_roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `uuid` char(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL,
  `role_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uuid` (`uuid`),
  UNIQUE KEY `tenant_user_roles_user_id_role_id_d9ff5f4d_uniq` (`user_id`,`role_id`),
  KEY `tenant_user_roles_role_id_bce0e339_fk_tenant_roles_id` (`role_id`),
  KEY `tenant_user_roles_created_at_932b62dd` (`created_at`),
  KEY `tenant_user_roles_is_deleted_41db120d` (`is_deleted`),
  CONSTRAINT `tenant_user_roles_role_id_bce0e339_fk_tenant_roles_id` FOREIGN KEY (`role_id`) REFERENCES `tenant_roles` (`id`),
  CONSTRAINT `tenant_user_roles_user_id_9df6d0b5_fk_platform_users_id` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `token_blacklist_blacklistedtoken`
--

DROP TABLE IF EXISTS `token_blacklist_blacklistedtoken`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `token_blacklist_blacklistedtoken` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `blacklisted_at` datetime(6) NOT NULL,
  `token_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_id` (`token_id`),
  CONSTRAINT `token_blacklist_blacklistedtoken_token_id_3cc7fe56_fk` FOREIGN KEY (`token_id`) REFERENCES `token_blacklist_outstandingtoken` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `token_blacklist_outstandingtoken`
--

DROP TABLE IF EXISTS `token_blacklist_outstandingtoken`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `token_blacklist_outstandingtoken` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `token` longtext NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `expires_at` datetime(6) NOT NULL,
  `user_id` bigint DEFAULT NULL,
  `jti` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_blacklist_outstandingtoken_jti_hex_d9bdf6f7_uniq` (`jti`),
  KEY `token_blacklist_outs_user_id_83bc629a_fk_platform_` (`user_id`),
  CONSTRAINT `token_blacklist_outs_user_id_83bc629a_fk_platform_` FOREIGN KEY (`user_id`) REFERENCES `platform_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-19 17:30:17
