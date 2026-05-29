<?php
// controllers/VentaController.php
header('Content-Type: application/json');
require_once __DIR__ . '/../models/Venta.php';
require_once __DIR__ . '/../models/Carrito.php';

class VentaController {
    private $ventaModel;
    private $carritoModel;

    public function __construct($db) {
        $this->ventaModel = new Venta($db);
        $this->carritoModel = new Carrito($db);
    }

    // POST /api/ventas
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $usuario_id = $data['usuario_id'] ?? 0;
        $items = $this->carritoModel->getCart($usuario_id);
        
        if (empty($items)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Carrito vacío']);
            return;
        }
        
        $total = $this->carritoModel->getTotal($usuario_id);
        
        $this->ventaModel->usuario_id = $usuario_id;
        $this->ventaModel->total = $total;
        $this->ventaModel->metodo_pago = $data['metodo_pago'] ?? 'efectivo';
        $this->ventaModel->direccion_envio = $data['direccion_envio'] ?? '';
        
        $venta_id = $this->ventaModel->create($items);
        
        if ($venta_id) {
            $this->carritoModel->clearCart($usuario_id);
            echo json_encode([
                'success' => true, 
                'venta_id' => $venta_id, 
                'total' => $total,
                'message' => 'Venta realizada exitosamente'
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al procesar la venta']);
        }
    }

    // GET /api/ventas
    public function getAll() {
        $ventas = $this->ventaModel->getAll();
        echo json_encode(['success' => true, 'data' => $ventas]);
    }

    // GET /api/ventas/usuario/{id}
    public function getByUser($usuario_id) {
        $ventas = $this->ventaModel->getByUser($usuario_id);
        echo json_encode(['success' => true, 'data' => $ventas]);
    }

    // GET /api/ventas/{id}/detalle
    public function getDetail($venta_id) {
        $detalle = $this->ventaModel->getDetail($venta_id);
        echo json_encode(['success' => true, 'data' => $detalle]);
    }

    // PUT /api/ventas/{id}/estado
    public function updateStatus($venta_id) {
        $data = json_decode(file_get_contents("php://input"), true);
        $estado = $data['estado'] ?? '';
        
        $result = $this->ventaModel->updateStatus($venta_id, $estado);
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Estado actualizado']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al actualizar estado']);
        }
    }
}
?>
<?php
// controllers/VentaController.php
header('Content-Type: application/json');
require_once __DIR__ . '/../models/Venta.php';
require_once __DIR__ . '/../models/Carrito.php';

class VentaController {
    private $ventaModel;
    private $carritoModel;

    public function __construct($db) {
        $this->ventaModel = new Venta($db);
        $this->carritoModel = new Carrito($db);
    }

    // POST /api/ventas
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $usuario_id = $data['usuario_id'] ?? 0;
        $items = $this->carritoModel->getCart($usuario_id);
        
        if (empty($items)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Carrito vacío']);
            return;
        }
        
        $total = $this->carritoModel->getTotal($usuario_id);
        
        $this->ventaModel->usuario_id = $usuario_id;
        $this->ventaModel->total = $total;
        $this->ventaModel->metodo_pago = $data['metodo_pago'] ?? 'efectivo';
        $this->ventaModel->direccion_envio = $data['direccion_envio'] ?? '';
        
        $venta_id = $this->ventaModel->create($items);
        
        if ($venta_id) {
            $this->carritoModel->clearCart($usuario_id);
            echo json_encode([
                'success' => true, 
                'venta_id' => $venta_id, 
                'total' => $total,
                'message' => 'Venta realizada exitosamente'
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al procesar la venta']);
        }
    }

    // GET /api/ventas
    public function getAll() {
        $ventas = $this->ventaModel->getAll();
        echo json_encode(['success' => true, 'data' => $ventas]);
    }

    // GET /api/ventas/usuario/{id}
    public function getByUser($usuario_id) {
        $ventas = $this->ventaModel->getByUser($usuario_id);
        echo json_encode(['success' => true, 'data' => $ventas]);
    }

    // GET /api/ventas/{id}/detalle
    public function getDetail($venta_id) {
        $detalle = $this->ventaModel->getDetail($venta_id);
        echo json_encode(['success' => true, 'data' => $detalle]);
    }

    // PUT /api/ventas/{id}/estado
    public function updateStatus($venta_id) {
        $data = json_decode(file_get_contents("php://input"), true);
        $estado = $data['estado'] ?? '';
        
        $result = $this->ventaModel->updateStatus($venta_id, $estado);
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Estado actualizado']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al actualizar estado']);
        }
    }
}
?>
<?php
// controllers/UsuarioController.php
header('Content-Type: application/json');
require_once __DIR__ . '/../models/Usuario.php';

class UsuarioController {
    private $usuarioModel;

    public function __construct($db) {
        $this->usuarioModel = new Usuario($db);
    }

    // POST /api/login
    public function login() {
        $data = json_decode(file_get_contents("php://input"), true);
        $username = $data['username'] ?? '';
        $password = $data['password'] ?? '';
        
        $user = $this->usuarioModel->authenticate($username, $password);
        
        if ($user) {
            echo json_encode(['success' => true, 'user' => $user]);
        } else {
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Credenciales incorrectas']);
        }
    }

    // GET /api/usuarios
    public function getAll() {
        $usuarios = $this->usuarioModel->getAll();
        echo json_encode(['success' => true, 'data' => $usuarios]);
    }

    // GET /api/usuarios/{id}
    public function getById($id) {
        $usuario = $this->usuarioModel->getById($id);
        if ($usuario) {
            echo json_encode(['success' => true, 'data' => $usuario]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Usuario no encontrado']);
        }
    }

    // POST /api/usuarios
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $this->usuarioModel->username = $data['username'] ?? '';
        $this->usuarioModel->password = $data['password'] ?? '';
        $this->usuarioModel->email = $data['email'] ?? '';
        $this->usuarioModel->rol = $data['rol'] ?? 'cliente';
        $this->usuarioModel->nombre_completo = $data['nombre_completo'] ?? '';
        $this->usuarioModel->telefono = $data['telefono'] ?? '';
        $this->usuarioModel->direccion = $data['direccion'] ?? '';
        
        $result = $this->usuarioModel->create();
        
        if ($result) {
            echo json_encode(['success' => true, 'id' => $result, 'message' => 'Usuario creado exitosamente']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al crear usuario o usuario ya existe']);
        }
    }

    // PUT /api/usuarios/{id}
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $this->usuarioModel->id = $id;
        $this->usuarioModel->email = $data['email'] ?? '';
        $this->usuarioModel->rol = $data['rol'] ?? '';
        $this->usuarioModel->nombre_completo = $data['nombre_completo'] ?? '';
        $this->usuarioModel->telefono = $data['telefono'] ?? '';
        $this->usuarioModel->direccion = $data['direccion'] ?? '';
        
        $result = $this->usuarioModel->update();
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Usuario actualizado']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al actualizar usuario']);
        }
    }

    // DELETE /api/usuarios/{id}
    public function delete($id) {
        $result = $this->usuarioModel->delete($id);
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Usuario eliminado']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Error al eliminar usuario']);
        }
    }
}
?>
