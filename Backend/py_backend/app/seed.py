import os
from datetime import date

from sqlmodel import Session, select, delete

from app.db import engine
from infraestructure.database import (
    DimensionORM,
    ActivoORM,
    ControlORM,
    EmpresaORM,
    FormularioORM,
    FormularioPreguntaORM,
    EvaluacionORM,
    PreguntaORM,
    RiesgoORM,
    RiesgoVulnerabilidadORM,
    RolORM,
    UsuarioORM,
    VulnerabilidadORM,
)


def _is_enabled(name: str, default: str = "true") -> bool:
    value = os.getenv(name, default).strip().lower()
    return value in {"1", "true", "yes", "on"}


def _seed_empresas(session: Session) -> None:
    empresas_seed = [
        {"nombre": "ACME Ciberseguridad", "sector": "Servicios", "tamano": "Mediana"},
        {"nombre": "Finanzas Orion", "sector": "Financiero", "tamano": "Grande"},
    ]
    existing_names = {item.nombre for item in session.exec(select(EmpresaORM)).all()}
    for item in empresas_seed:
        if item["nombre"] in existing_names:
            continue
        session.add(EmpresaORM(**item))
    
    session.flush()


def _seed_roles_and_users(session: Session) -> None:
    expected_roles = ["admin", "evaluator", "user_nivel_bajo", "user_nivel_medio", "user_nivel_alto"]
    existing_roles = {
        role.nombre: role
        for role in session.exec(select(RolORM)).all()
    }

    for role_name in expected_roles:
        if role_name not in existing_roles:
            role = RolORM(nombre=role_name)
            session.add(role)
            existing_roles[role_name] = role

    session.flush()
    
    empresa_acme = session.exec(select(EmpresaORM).where(EmpresaORM.nombre == "ACME Ciberseguridad")).first()
    empresa_id = empresa_acme.id_empresa if empresa_acme else None
    empresa_orion = session.exec(select(EmpresaORM).where(EmpresaORM.nombre == "Finanzas Orion")).first()
    orion_id = empresa_orion.id_empresa if empresa_orion else None

    users_seed = [
        {
            "nombre": "Admin Principal",
            "correo": "admin@gmail.com",
            "telefono": "+57 3000000001",
            "password": "Admin2026!Secure*",
            "rol": "admin",
            "id_empresa": None,
        },
        {
            "nombre": "Evaluador Demo",
            "correo": "evaluador@mvp.local",
            "telefono": "+57 3000000002",
            "password": "ChangeMe123!",
            "rol": "evaluator",
            "id_empresa": None,
        },
        {
            "nombre": "Usuario Nivel Bajo (ACME)",
            "correo": "usuario1@mvp.local",
            "telefono": "+57 3000000003",
            "password": "OrgUser123!",
            "rol": "user_nivel_bajo",
            "id_empresa": empresa_id,
        },
        {
            "nombre": "Usuario Nivel Medio (ACME)",
            "correo": "usuario2@mvp.local",
            "telefono": "+57 3000000004",
            "password": "OrgUser123!",
            "rol": "user_nivel_medio",
            "id_empresa": empresa_id,
        },
        {
            "nombre": "Usuario Nivel Alto (ACME)",
            "correo": "usuario3@mvp.local",
            "telefono": "+57 3000000005",
            "password": "OrgUser123!",
            "rol": "user_nivel_alto",
            "id_empresa": empresa_id,
        },
        {
            "nombre": "Carlos Operativo (Orion)",
            "correo": "orion1@mvp.local",
            "telefono": "+57 3000000006",
            "password": "OrgUser123!",
            "rol": "user_nivel_bajo",
            "id_empresa": orion_id,
        },
        {
            "nombre": "Laura TI (Orion)",
            "correo": "orion2@mvp.local",
            "telefono": "+57 3000000007",
            "password": "OrgUser123!",
            "rol": "user_nivel_medio",
            "id_empresa": orion_id,
        },
        {
            "nombre": "Roberto Gerencia (Orion)",
            "correo": "orion3@mvp.local",
            "telefono": "+57 3000000008",
            "password": "OrgUser123!",
            "rol": "user_nivel_alto",
            "id_empresa": orion_id,
        },
    ]

    existing_users = session.exec(select(UsuarioORM)).all()
    existing_emails = {user.correo for user in existing_users}

    admin_role_id = existing_roles["admin"].id_rol
    admin_user = next((u for u in existing_users if u.id_rol == admin_role_id), None)
    if admin_user is not None:
        admin_user.nombre = "Admin Principal"
        admin_user.correo = "admin@gmail.com"
        admin_user.telefono = "+57 3000000001"
        admin_user.password = "Admin2026!Secure*"
        admin_user.activo = True
        session.add(admin_user)
        existing_emails.add("admin@gmail.com")

    for user in users_seed:
        if user["rol"] == "admin" and admin_user is not None:
            continue
        if user["correo"] in existing_emails:
            continue
        session.add(
            UsuarioORM(
                nombre=user["nombre"],
                correo=user["correo"],
                telefono=user["telefono"],
                activo=True,
                password=user["password"],
                id_rol=existing_roles[user["rol"]].id_rol,
                id_empresa=user["id_empresa"],
            )
        )

    session.flush()


def _seed_dimensions(session: Session) -> dict[str, DimensionORM]:
    dimensions_data = [
        {"categoria": "Propiedad de Seguridad", "nombre": "Confidencialidad"},
        {"categoria": "Propiedad de Seguridad", "nombre": "Integridad"},
        {"categoria": "Propiedad de Seguridad", "nombre": "Disponibilidad"},
        {"categoria": "Tipo de Control", "nombre": "Preventivo"},
        {"categoria": "Tipo de Control", "nombre": "Detectivo"},
        {"categoria": "Tipo de Control", "nombre": "Correctivo"},
        {"categoria": "Conceptos de Ciberseguridad", "nombre": "Identificar"},
        {"categoria": "Conceptos de Ciberseguridad", "nombre": "Proteger"},
        {"categoria": "Conceptos de Ciberseguridad", "nombre": "Detectar"},
        {"categoria": "Conceptos de Ciberseguridad", "nombre": "Responder"},
        {"categoria": "Conceptos de Ciberseguridad", "nombre": "Recuperar"},
        {"categoria": "Capacidades Operativas", "nombre": "Gobierno"},
        {"categoria": "Capacidades Operativas", "nombre": "Gestión de activos"},
        {"categoria": "Capacidades Operativas", "nombre": "Seguridad de la información"},
        {"categoria": "Capacidades Operativas", "nombre": "Seguridad de los RRHH"},
        {"categoria": "Capacidades Operativas", "nombre": "Seguridad física"},
        {"categoria": "Capacidades Operativas", "nombre": "Seguridad de sistemas y redes"},
        {"categoria": "Capacidades Operativas", "nombre": "Seguridad de aplicaciones"},
        {"categoria": "Capacidades Operativas", "nombre": "Configuración segura"},
        {"categoria": "Capacidades Operativas", "nombre": "Gestión de identidades y accesos"},
        {"categoria": "Capacidades Operativas", "nombre": "Gestión de amenazas y vulnerabilidades"},
        {"categoria": "Capacidades Operativas", "nombre": "Continuidad"},
        {"categoria": "Capacidades Operativas", "nombre": "Seguridad de las relaciones con proveedores"},
        {"categoria": "Capacidades Operativas", "nombre": "Cumplimiento legal y normativo"},
        {"categoria": "Capacidades Operativas", "nombre": "Gestión de eventos de seguridad"},
        {"categoria": "Capacidades Operativas", "nombre": "Aseguramiento de la información"},
        {"categoria": "Dominios de Seguridad", "nombre": "Gobernanza y ecosistema"},
        {"categoria": "Dominios de Seguridad", "nombre": "Protección"},
        {"categoria": "Dominios de Seguridad", "nombre": "Defensa"},
        {"categoria": "Dominios de Seguridad", "nombre": "Resiliencia"}
    ]
    
    dim_map = {}
    existing = {d.nombre: d for d in session.exec(select(DimensionORM)).all()}
    
    for d_data in dimensions_data:
        name = d_data["nombre"]
        if name in existing:
            dim_map[name] = existing[name]
        else:
            new_dim = DimensionORM(**d_data)
            session.add(new_dim)
            session.flush()
            dim_map[name] = new_dim
            
    return dim_map

def _seed_controls(session: Session, dim_map: dict[str, DimensionORM]) -> None:
    try:
        from app.iso_seed import controls_seed
    except ImportError:
        controls_seed = []

    existing_controls = {
        item.nombre: item for item in session.exec(select(ControlORM)).all()
    }
    for item in controls_seed:
        c_conf = item.pop("confidencialidad", False)
        c_int = item.pop("integridad", False)
        c_disp = item.pop("disponibilidad", False)
        item.pop("dimensiones", None) # Remove the old int field if it exists
        
        dims = []
        if c_conf and "Confidencialidad" in dim_map:
            dims.append(dim_map["Confidencialidad"])
        if c_int and "Integridad" in dim_map:
            dims.append(dim_map["Integridad"])
        if c_disp and "Disponibilidad" in dim_map:
            dims.append(dim_map["Disponibilidad"])
            
        # By default ISO 27002 controls are Preventivo
        if "Preventivo" in dim_map:
            dims.append(dim_map["Preventivo"])
            
        if item["nombre"] in existing_controls:
            c = existing_controls[item["nombre"]]
            c.dimensiones = dims
            session.add(c)
        else:
            c = ControlORM(**item)
            c.dimensiones = dims
            session.add(c)
    session.flush()


def _seed_preguntas(session: Session) -> None:
    """Inserta y actualiza el banco masivo ISO 27001:2022 vinculándolo a los 3 niveles de formularios."""
    try:
        from app.questions_bank_seed import preguntas_banco
    except ImportError:
        preguntas_banco = []

    formulario_general = (
        session.exec(select(FormularioORM).where(FormularioORM.nombre.like("%General%"))).first()
        or session.exec(select(FormularioORM).where(FormularioORM.nombre.like("%Completo%"))).first()
    )
    formulario_tecnico = session.exec(
        select(FormularioORM).where(FormularioORM.nombre.like("%Técnico%") | FormularioORM.nombre.like("%Tecnico%"))
    ).first()
    formulario_estrategico = session.exec(
        select(FormularioORM).where(FormularioORM.nombre.like("%Estratégico%") | FormularioORM.nombre.like("%Estrategico%"))
    ).first()

    existing_questions = {p.texto: p for p in session.exec(select(PreguntaORM)).all()}
    existing_links = {(lp.id_formulario, lp.id_pregunta) for lp in session.exec(select(FormularioPreguntaORM)).all()}

    for item in preguntas_banco:
        texto = item["texto"]
        if texto in existing_questions:
            p = existing_questions[texto]
            p.peso = item["peso"]
            p.dimension = item["dimension"]
            session.add(p)
            session.flush()
        else:
            p = PreguntaORM(
                texto=texto,
                peso=item["peso"],
                dimension=item["dimension"],
            )
            session.add(p)
            session.flush()
            existing_questions[texto] = p

        tipo = item.get("formulario_tipo", "general")
        target_forms = []
        if tipo in ("general", "completo"):
            if formulario_general:
                target_forms.append(formulario_general)
        elif tipo == "tecnico":
            if formulario_tecnico:
                target_forms.append(formulario_tecnico)
        elif tipo == "estrategico":
            if formulario_estrategico:
                target_forms.append(formulario_estrategico)
        elif tipo == "tec_est":
            if formulario_tecnico:
                target_forms.append(formulario_tecnico)
            if formulario_estrategico:
                target_forms.append(formulario_estrategico)
        elif tipo == "todos":
            for f in (formulario_general, formulario_tecnico, formulario_estrategico):
                if f:
                    target_forms.append(f)

        for form in target_forms:
            link_key = (form.id_formulario, p.id_pregunta)
            if link_key not in existing_links:
                session.add(
                    FormularioPreguntaORM(
                        id_formulario=form.id_formulario,
                        id_pregunta=p.id_pregunta,
                    )
                )
                existing_links.add(link_key)

    session.flush()


def _seed_formularios(session: Session) -> None:
    from infraestructure.database.models import RolORM, FormularioRolORM
    roles = {r.nombre: r for r in session.exec(select(RolORM)).all()}
    forms_seed = [
        {
            "nombre": "Formulario General de Seguridad (Todos los Colaboradores)",
            "descripcion": "Cuestionario base en lenguaje neutro y accesible sobre hábitos de seguridad en el puesto de trabajo.",
            "activo": True,
            "roles": ["user_nivel_bajo", "user_nivel_medio", "user_nivel_alto"]
        },
        {
            "nombre": "Formulario Técnico de Ciberseguridad (Sistemas y TI)",
            "descripcion": "Cuestionario técnico y operativo orientado al equipo de TI.",
            "activo": True,
            "roles": ["user_nivel_medio", "user_nivel_alto"]
        },
        {
            "nombre": "Formulario Estratégico (Directivos y Gerencia)",
            "descripcion": "Cuestionario directivo enfocado en gobierno de la seguridad y gestión de riesgos.",
            "activo": True,
            "roles": ["user_nivel_alto"]
        }
    ]

    existing_forms = {f.nombre: f for f in session.exec(select(FormularioORM)).all()}

    for item in forms_seed:
        roles_names = item.pop("roles", [])
        if item["nombre"] in existing_forms:
            form = existing_forms[item["nombre"]]
        else:
            form = FormularioORM(**item)
            session.add(form)
            session.flush()
            existing_forms[item["nombre"]] = form
            
        # Ensure role mapping
        session.exec(delete(FormularioRolORM).where(FormularioRolORM.id_formulario == form.id_formulario))
        for r_name in roles_names:
            if r_name in roles:
                session.add(FormularioRolORM(id_formulario=form.id_formulario, id_rol=roles[r_name].id_rol))

    session.flush()

    session.flush()


def _seed_vulnerabilities(session: Session) -> None:
    empresa = session.exec(select(EmpresaORM).where(EmpresaORM.nombre == "ACME Ciberseguridad")).first()
    if empresa is None:
        return

    activo = session.exec(select(ActivoORM).where(ActivoORM.nombre == "Servidor Principal")).first()
    if activo is None:
        activo = ActivoORM(nombre="Servidor Principal", valor=9, id_empresa=empresa.id_empresa)
        session.add(activo)
        session.flush()

    riesgo = session.exec(select(RiesgoORM).where(RiesgoORM.descripcion == "Exfiltracion de datos")).first()
    if riesgo is None:
        riesgo = RiesgoORM(descripcion="Exfiltracion de datos", impacto=9, probabilidad=8, id_activo=activo.id_activo)
        session.add(riesgo)
        session.flush()

    vulnerability_descriptions = [
        "Credenciales debiles",
        "Software desactualizado",
        "Falta de MFA",
    ]
    for description in vulnerability_descriptions:
        vulnerability = session.exec(
            select(VulnerabilidadORM).where(VulnerabilidadORM.descripcion == description)
        ).first()
        if vulnerability is None:
            vulnerability = VulnerabilidadORM(descripcion=description)
            session.add(vulnerability)
            session.flush()

        link = session.exec(
            select(RiesgoVulnerabilidadORM).where(
                RiesgoVulnerabilidadORM.id_riesgo == riesgo.id_riesgo,
                RiesgoVulnerabilidadORM.id_vulnerabilidad == vulnerability.id_vulnerabilidad,
            )
        ).first()
        if link is None:
            session.add(
                RiesgoVulnerabilidadORM(
                    id_riesgo=riesgo.id_riesgo,
                    id_vulnerabilidad=vulnerability.id_vulnerabilidad,
                )
            )


def _seed_evaluaciones(session: Session) -> None:
    empresa = session.exec(select(EmpresaORM).where(EmpresaORM.nombre == "ACME Ciberseguridad")).first() or session.exec(select(EmpresaORM)).first()
    if empresa is None:
        return

    evaluador = session.exec(select(UsuarioORM).where(UsuarioORM.correo == "evaluador@mvp.local")).first()
    eval_id = evaluador.id_usuario if evaluador else None

    u_bajo = session.exec(select(UsuarioORM).where(UsuarioORM.correo == "usuario1@mvp.local")).first()
    u_medio = session.exec(select(UsuarioORM).where(UsuarioORM.correo == "usuario2@mvp.local")).first()
    u_alto = session.exec(select(UsuarioORM).where(UsuarioORM.correo == "usuario3@mvp.local")).first()

    f_general = session.exec(select(FormularioORM).where(FormularioORM.nombre.like("%General%"))).first()
    f_tecnico = session.exec(select(FormularioORM).where(FormularioORM.nombre.like("%Técnico%") | FormularioORM.nombre.like("%Tecnico%"))).first()
    f_estrategico = session.exec(select(FormularioORM).where(FormularioORM.nombre.like("%Estratégico%") | FormularioORM.nombre.like("%Estrategico%"))).first()

    all_evals = session.exec(select(EvaluacionORM)).all()

    def _build_answers(form_id: int, level_kind: str) -> dict:
        links = session.exec(select(FormularioPreguntaORM).where(FormularioPreguntaORM.id_formulario == form_id)).all()
        ans = {}
        for idx, lnk in enumerate(links):
            q = session.get(PreguntaORM, lnk.id_pregunta)
            if not q:
                continue
            txt = q.texto.lower()
            is_reverse = any(p in txt for p in (
                "deja papeles, carpetas o notas",
                "comparte su contraseña",
                "anota sus contraseñas en notas adhesivas",
                "conecta memorias usb personales",
            ))
            if level_kind == "bajo":
                if "redes sociales" in txt or "remitente real" in txt or "herramientas gratuitas" in txt:
                    val = 2
                    com = "Se observaron casos de uso de convertidores PDF gratuitos y exposición involuntaria en fotos."
                elif "vpn" in txt or "bloquea" in txt:
                    val = 4
                    com = "Cumplimiento adecuado en bloqueo de sesión y uso de VPN corporativa."
                else:
                    val = [3, 4, 2, 4, 3][idx % 5]
                    com = "Evaluación operativa de hábitos en puesto de trabajo." if idx % 4 == 0 else ""
                if is_reverse:
                    val = 6 - val
            elif level_kind == "medio":
                if "siem" in txt or "restauración de datos" in txt or "activos de información críticos" in txt or "entes reguladores" in txt:
                    val = 2
                    com = "Brecha técnica: logs no centralizados en SIEM y sin simulacros recientes de restauración."
                elif "document" in (q.dimension or "").lower():
                    val = 2
                    com = "Control aplicado operativamente por TI pero sin procedimiento formal documentado."
                else:
                    val = [4, 5, 3, 4, 4][idx % 5]
                    com = "Control técnico verificado en infraestructura." if idx % 5 == 0 else ""
            else:
                if "activos de información críticos" in txt or "entes reguladores" in txt:
                    val = 5
                    com = "La gerencia considera que el inventario y protocolo regulatorio están completamente cubiertos."
                elif "simulación o pruebas de crisis" in txt or "rto" in txt:
                    val = 2
                    com = "Pendiente definir RTO/RPO formales y ejecutar simulacro anual de ransomware con el comité."
                else:
                    val = [4, 5, 4, 3, 5][idx % 5]
                    com = "Aprobado en comité directivo." if idx % 4 == 0 else ""
            ans[str(q.id_pregunta)] = {"valor": val, "comentario": com}
        return ans

    seed_pairs = [
        (u_bajo, f_general, "bajo"),
        (u_medio, f_tecnico, "medio"),
        (u_alto, f_estrategico, "alto"),
    ]

    for user_obj, form_obj, kind in seed_pairs:
        if not user_obj or not form_obj or user_obj.id_usuario is None or form_obj.id_formulario is None:
            continue
        existing = next(
            (e for e in all_evals if e.id_usuario == user_obj.id_usuario and e.id_formulario == form_obj.id_formulario),
            None,
        )
        answers_dict = _build_answers(form_obj.id_formulario, kind)
        if existing:
            if not existing.datos_respuestas or len(existing.datos_respuestas) == 0:
                existing.datos_respuestas = answers_dict
                existing.estado = "Finalizada"
                existing.id_evaluador = eval_id
                session.add(existing)
        else:
            ev = EvaluacionORM(
                fecha=date.today(),
                estado="Finalizada",
                id_usuario=user_obj.id_usuario,
                id_empresa=empresa.id_empresa,
                id_evaluador=eval_id,
                id_formulario=form_obj.id_formulario,
                datos_respuestas=answers_dict,
            )
            session.add(ev)

    # Semillas adicionales en Finanzas Orion para probar estados "En progreso" y "pendiente"
    empresa_orion = session.exec(select(EmpresaORM).where(EmpresaORM.nombre == "Finanzas Orion")).first()
    if empresa_orion and empresa_orion.id_empresa is not None:
        o_bajo = session.exec(select(UsuarioORM).where(UsuarioORM.correo == "orion1@mvp.local")).first()
        o_medio = session.exec(select(UsuarioORM).where(UsuarioORM.correo == "orion2@mvp.local")).first()

        # 1. Evaluación En progreso (parcial: primeras 12 preguntas respondidas) para orion1@mvp.local
        if o_bajo and o_bajo.id_usuario is not None and f_general and f_general.id_formulario is not None:
            ex_o1 = next(
                (e for e in all_evals if e.id_usuario == o_bajo.id_usuario and e.id_formulario == f_general.id_formulario),
                None,
            )
            if not ex_o1:
                full_ans = _build_answers(f_general.id_formulario, "bajo")
                partial_ans = dict(list(full_ans.items())[:12])
                session.add(
                    EvaluacionORM(
                        fecha=date.today(),
                        estado="En progreso",
                        id_usuario=o_bajo.id_usuario,
                        id_empresa=empresa_orion.id_empresa,
                        id_evaluador=eval_id,
                        id_formulario=f_general.id_formulario,
                        datos_respuestas=partial_ans,
                    )
                )

        # 2. Evaluación Pendiente (0% respondida) para orion2@mvp.local
        if o_medio and o_medio.id_usuario is not None and f_tecnico and f_tecnico.id_formulario is not None:
            ex_o2 = next(
                (e for e in all_evals if e.id_usuario == o_medio.id_usuario and e.id_formulario == f_tecnico.id_formulario),
                None,
            )
            if not ex_o2:
                session.add(
                    EvaluacionORM(
                        fecha=date.today(),
                        estado="pendiente",
                        id_usuario=o_medio.id_usuario,
                        id_empresa=empresa_orion.id_empresa,
                        id_evaluador=eval_id,
                        id_formulario=f_tecnico.id_formulario,
                        datos_respuestas={},
                    )
                )

    session.flush()


def seed_data_if_enabled() -> None:
    if not _is_enabled("SEED_ON_STARTUP", default="true"):
        return

    with Session(engine) as session:
        _seed_empresas(session)
        _seed_roles_and_users(session)
        dim_map = _seed_dimensions(session)
        _seed_controls(session, dim_map)
        # Los formularios deben existir ANTES que las preguntas para poder vincularlas
        _seed_formularios(session)
        _seed_preguntas(session)
        _seed_vulnerabilities(session)
        _seed_evaluaciones(session)
        session.commit()