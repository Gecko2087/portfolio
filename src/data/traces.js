// One real request per app, followed from the browser to the database.
// Every snippet is an excerpt of the project repository; shorten, never invent.
export const traces = {
  helpdesk: {
    es: ['Qué pasa cuando corriges una prioridad', 'React envía el impacto, la urgencia y el motivo.', 'El Worker valida los datos con un esquema y calcula la prioridad en el servidor.', 'La consulta solo toca un ticket de ese visitante y escribe si algo cambió. El evento del historial va en el mismo lote.'],
    en: ['What happens when you correct a priority', 'React sends the impact, the urgency and the reason.', 'The Worker validates the data against a schema and works out the priority on the server.', 'The query only touches that visitor’s ticket and writes only if something changed. The history event goes in the same batch.'],
    tech: ['React', 'Cloudflare Workers', 'D1, SQL'],
    code: ['PATCH /api/tickets/:id/priority\n{ impact, urgency, reason }', 'const input = await parse(\n  request, reviewPrioritySchema\n);\nreturn input\n  ? reviewPriority(db, owner, id, input)\n  : error(\'Datos inválidos.\', 400);', 'UPDATE Ticket\nSET impact=?, urgency=?,\n    priority=?, updatedAt=?\nWHERE id=? AND sandboxId=?\n  AND (impact != ? OR urgency != ?)'],
  },
  gamerhub: {
    es: ['Qué pasa cuando guardas un favorito', 'React envía el juego al perfil activo.', 'El servidor busca el perfil junto con su dueño. Si pertenece a otra sesión, responde 404.', 'La clave combina perfil y juego, así que un favorito no puede repetirse. Al borrar el perfil se borra su lista.'],
    en: ['What happens when you save a favorite', 'React sends the game to the active profile.', 'The server looks up the profile together with its owner. If it belongs to another session, it returns 404.', 'The key combines profile and game, so a favorite can’t be duplicated. Deleting the profile deletes its list.'],
    tech: ['React', 'Cloudflare Workers', 'D1, SQL'],
    code: ['POST /api/profiles/:id/watchlist\n{ gameId }', 'const profile = id && await db.prepare(\n  \'SELECT * FROM profiles WHERE id=? AND owner=?\'\n).bind(id, user.id).first();\nif (id && !profile)\n  return fail(\'Perfil no encontrado.\', 404);', 'CREATE TABLE favorites (\n  profile TEXT NOT NULL\n    REFERENCES profiles(id) ON DELETE CASCADE,\n  game TEXT NOT NULL,\n  PRIMARY KEY(profile,game)\n);'],
  },
  passforge: {
    es: ['Qué pasa cuando guardas una clave de ejemplo', 'El navegador la genera con Web Crypto y la envía con sus opciones.', 'La ruta exige una sesión, valida los datos y cifra con AES-GCM.', 'Prisma guarda el texto cifrado. Está atado a su dueño y a su registro, así que no sirve si se copia a otra fila.'],
    en: ['What happens when you save a sample password', 'The browser generates it with Web Crypto and sends it with its options.', 'The route requires a session, validates the data and encrypts with AES-GCM.', 'Prisma stores the ciphertext. It is tied to its owner and record, so it is useless if copied to another row.'],
    tech: ['Next.js, TypeScript', 'Route Handlers', 'Prisma, D1'],
    code: ['POST /api/passwords\n{ title, password, length, … }', 'const id = crypto.randomUUID();\nconst encryptedPassword =\n  await encryptPassword(\n    password, session.user.id, id\n  );', 'model Password {\n  id                String @id\n  encryptedPassword String\n  userId            String\n  // …\n  @@index([userId])\n}'],
  },
  taskapi: {
    es: ['Qué pasa si un empleado toca una tarea ajena', 'Vue pide cambiar el estado de una tarea.', 'Sanctum identifica al usuario y el middleware revisa su rol. Después, el repositorio busca la tarea solo entre las suyas.', 'La tarea ajena no cambia. Una prueba de integración lo comprueba contra la base de datos.'],
    en: ['What happens if an employee touches someone else’s task', 'Vue asks to change the status of a task.', 'Sanctum identifies the user and middleware checks the role. Then the repository looks for the task only among their own.', 'The other person’s task stays the same. An integration test checks it against the database.'],
    tech: ['Vue', 'Laravel, Sanctum', 'PHPUnit, SQL'],
    code: ['PATCH /api/users/:user/tasks/:task\n{ status: \'completed\' }', '$task = DemoScope::tasks()\n  ->where(\'user_id\', $request->user()->id)\n  ->findOrFail($id);', '$this->assertDatabaseHas(\'tasks\', [\n  \'id\' => $task->id,\n  \'user_id\' => $other->id,\n  \'status\' => \'to_do\'\n]);'],
  },
};
