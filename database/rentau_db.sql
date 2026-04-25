DROP DATABASE IF EXISTS rentau_db;
CREATE DATABASE rentau_db;
USE rentau_db;

-- usuarios 
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    p_nombre VARCHAR(50) NOT NULL,
    s_nombre VARCHAR(50),
    a_paterno VARCHAR(50) NOT NULL,
    a_materno VARCHAR(50),
    correo VARCHAR(100) NOT NULL UNIQUE,
    telefono VARCHAR(15),
    departamento VARCHAR(10) NOT NULL UNIQUE, -- Tu llave relacional
    password VARCHAR(255) NOT NULL,
    codigo VARCHAR(4) NOT NULL,
    rol ENUM('admin', 'inquilino') DEFAULT 'inquilino',
    estado ENUM('activo', 'inactivo') DEFAULT 'activo',
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

select * from usuarios;
ALTER TABLE usuarios CHANGE COLUMN fecha_registro fecha_ingreso TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE usuarios 
MODIFY COLUMN s_nombre VARCHAR(50) NULL,
MODIFY COLUMN a_materno VARCHAR(50) NULL,
MODIFY COLUMN telefono VARCHAR(15) NULL;

ALTER TABLE usuarios 
ADD CONSTRAINT fk_depto 
FOREIGN KEY (departamento) REFERENCES departamentos(num_depto);


-- departamentos 
CREATE TABLE departamentos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    num_depto VARCHAR(10) NOT NULL UNIQUE,
    estado ENUM('disponible', 'ocupado') DEFAULT 'disponible'
);

SELECT DISTINCT departamento 
FROM usuarios 
WHERE departamento NOT IN (SELECT num_depto FROM departamentos);

INSERT INTO departamentos (num_depto) VALUES ('101'), ('102'), ('103'), ('201');
INSERT INTO departamentos (num_depto) VALUES ('admin'), ('008');

INSERT INTO departamentos (num_depto, estado)
SELECT DISTINCT departamento, 'disponible'
FROM usuarios
WHERE departamento NOT IN (SELECT num_depto FROM departamentos);

UPDATE departamentos 
SET estado = 'ocupado' 
WHERE num_depto IN (SELECT departamento FROM usuarios);

DELIMITER //

CREATE TRIGGER despues_de_registrar_inquilino
AFTER INSERT ON usuarios
FOR EACH ROW
BEGIN
    UPDATE departamentos 
    SET estado = 'ocupado' 
    WHERE num_depto = NEW.departamento;
END //
DELIMITER; 

DELIMITER //
CREATE TRIGGER despues_de_eliminar_inquilino
AFTER DELETE ON usuarios
FOR EACH ROW
BEGIN
    UPDATE departamentos 
    SET estado = 'disponible' 
    WHERE num_depto = OLD.departamento;
END //
DELIMITER ;

-- Solo traer los que nadie ha reclamado
SELECT num_depto FROM departamentos WHERE estado = 'disponible';

INSERT INTO departamentos (num_depto, estado) 
VALUES ('013', 'disponible');
INSERT INTO departamentos (num_depto, estado) 
VALUES ('143', 'disponible'), ('023', 'disponible'), ('032','disponible'), ('022', 'disponible');

SET SQL_SAFE_UPDATES = 0;

UPDATE departamentos 
SET estado = 'disponible' 
WHERE num_depto NOT IN (SELECT departamento FROM usuarios WHERE departamento IS NOT NULL);

SET SQL_SAFE_UPDATES = 1;

--- visitas 
CREATE TABLE visitas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    contacto VARCHAR(15) NOT NULL,
    fecha DATE NOT NULL,
    hora VARCHAR(20) NOT NULL,
    estado ENUM('pendiente', 'confirmada') DEFAULT 'pendiente'
);

-- faq 
CREATE TABLE faq (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pregunta VARCHAR(255) NOT NULL,
    respuesta TEXT NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- consumo de electricidad
CREATE TABLE consumos_electricidad (
    id_consumo INT PRIMARY KEY AUTO_INCREMENT,
    num_depto VARCHAR(10) NOT NULL, -- Relación con departamentos
    periodo DATE NOT NULL,          -- Guardaremos el primer día del mes (ej. 2026-02-01)
    lectura_anterior DECIMAL(10,2) NOT NULL,
    lectura_actual DECIMAL(10,2) NOT NULL,
    total_kwh DECIMAL(10,2) GENERATED ALWAYS AS (lectura_actual - lectura_anterior) STORED,
    monto_total DECIMAL(10,2) NOT NULL, -- Calculado en el Backend
    estado_pago ENUM('pendiente', 'pagado') DEFAULT 'pendiente',
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (num_depto) REFERENCES departamentos(num_depto)
);

DELIMITER //
CREATE TRIGGER antes_de_registrar_consumo
BEFORE INSERT ON consumos_electricidad
FOR EACH ROW
BEGIN
    -- Validamos que no sea una lectura incoherente para el mismo medidor
    IF NEW.lectura_actual < NEW.lectura_anterior THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inconsistencia: La lectura actual es menor a la anterior. Verifique si el medidor fue reemplazado.';
    END IF;
END //
DELIMITER ;


-- pago de alquiler... pendiente para la siguiente fase
CREATE TABLE pagos_alquiler (
    id_pago INT PRIMARY KEY AUTO_INCREMENT,
    num_depto VARCHAR(10),
    periodo DATE, -- Ejemplo: '2026-03-01'
    monto DECIMAL(10,2) DEFAULT 1200.00,
    fecha_pago DATETIME NULL, -- Se llena cuando el usuario paga
    fecha_vencimiento DATE, -- Día límite para ser "puntual"
    estatus ENUM('Pendiente', 'Pagado', 'Atrasado') DEFAULT 'Pendiente',
    es_puntual BOOLEAN DEFAULT FALSE, -- Clave para la "Racha"
    folio_ticket VARCHAR(20) UNIQUE,
    FOREIGN KEY (num_depto) REFERENCES usuarios(departamento)
);

show tables;
select * from usuarios; 
Describe usuarios; 
select * from departamentos;
DESCRIBE departamentos;
select * from pagos_alquiler; -- pendiente
select * from visitas; 
select * from faq;
select * from consumos_electricidad; 
