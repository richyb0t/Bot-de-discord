const {
  Client,
  GatewayIntentBits,
  Events,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionsBitField,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  StringSelectMenuBuilder,
} = require("discord.js");
require("dotenv").config();
const fetch = require("node-fetch");
const lyricsFinder = require("lyrics-finder");

const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  StreamType,
  entersState,
  VoiceConnectionStatus,
} = require('@discordjs/voice');

const idiomas = [
  { name: "Español", value: "es" },
  { name: "Inglés", value: "en" },
  { name: "Francés", value: "fr" },
  { name: "Alemán", value: "de" },
  { name: "Italiano", value: "it" },
  { name: "Portugués", value: "pt" },
  { name: "Ruso", value: "ru" },
  { name: "Chino", value: "zh" },
  { name: "Japonés", value: "ja" },
  { name: "Coreano", value: "ko" },
  { name: "Árabe", value: "ar" },
  { name: "Hindi", value: "hi" },
  { name: "Hebreo", value: "he" },
  { name: "Turco", value: "tr" },
  { name: "Holandés", value: "nl" },
  { name: "Sueco", value: "sv" },
  { name: "Griego", value: "el" },
  { name: "Polaco", value: "pl" },
  { name: "Checo", value: "cs" },
];

const express = require("express");
const app = express();

app.get("/", (_, res) => {
  res.send("Bot funcionando!");
});

// Importante: usar process.env.PORT
app.listen(process.env.PORT, () => {
  console.log("Servidor web activo");
});



const TRACKER_API_KEY = process.env.TRACKER_API_KEY;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates, // Necesario para mover usuarios en voz
    GatewayIntentBits.DirectMessages, // Para DMs del recordatorio
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, () => {
  console.log(`✅ Conectado como ${client.user.tag}`);
});


client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    
    // Comando /info
    if (interaction.commandName === "info") {
      const { guild } = interaction;
      const owner = await guild.fetchOwner();

      const embed = new EmbedBuilder()
        .setTitle(`📊 Información del servidor`)
        .setColor(0x00ae86)
        .setThumbnail(guild.iconURL({ dynamic: true }))
        .addFields(
          { name: "📛 Nombre", value: guild.name, inline: true },
          { name: "👥 Miembros", value: `${guild.memberCount}`, inline: true },
          { name: "🧑‍💼 Dueño", value: owner.user.tag, inline: true },
          {
            name: "📅 Creado el",
            value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`,
            inline: false,
          },
        )
        .setFooter({ text: `ID del servidor: ${guild.id}` });

      await interaction.reply({ embeds: [embed] });
    }

      if (interaction.commandName === 'user_set_phrase') {
        const frase = interaction.options.getString('frase');
        frasesPersonalizadas[interaction.user.id] = frase;

        await interaction.reply({
          content: `✅ Frase personalizada guardada:\n> "${frase}"`,
          ephemeral: true,
        });}
    // Comando /user
    else if (interaction.commandName === "user") {
      const user = interaction.options.getUser("usuario") || interaction.user;
      const member = await interaction.guild.members.fetch(user.id);

      const statusMap = {
        online: "🟢 En línea",
        idle: "🌙 Ausente",
        dnd: "⛔ No molestar",
        offline: "⚫ Desconectado",
      };
      const status = member.presence?.status || "offline";

      // Actividades excepto custom status
      const activities =
        member.presence?.activities?.filter((a) => a.type !== 4) || [];

      let actividadTexto = "Ninguna";
      if (activities.length > 0) {
        actividadTexto = activities
          .map((activity) => {
            switch (activity.type) {
              case 0: // Jugando
                return `🎮 Jugando a ${activity.name}${activity.details ? `\n> ${activity.details}` : ""}`;
              case 1: // Streaming
                return `📺 Transmitiendo ${activity.name}${activity.url ? `\n> ${activity.url}` : ""}`;
              case 2: // Escuchando
                return `🎧 Escuchando ${activity.name}${activity.details ? `\n> ${activity.details}` : ""}`;
              case 3: // Viendo
                return `👀 Viendo ${activity.name}`;
              default:
                return `${activity.name}`;
            }
          })
          .join("\n\n");
      }

      const roles =
        member.roles.cache
          .filter((r) => r.id !== interaction.guild.id)
          .map((r) => r.name)
          .join(", ") || "Ninguno";

      const embedUser = new EmbedBuilder()
        .setTitle(`👤 Información de ${user.tag}`)
        .setThumbnail(user.displayAvatarURL({ dynamic: true }))
        .setColor(0x0099ff)
        .addFields(
          { name: "🆔 ID", value: user.id, inline: true },
          { name: "🤖 Bot", value: user.bot ? "Sí" : "No", inline: true },
          { name: "💠 Estado", value: statusMap[status], inline: true },
          {
            name: "📅 Cuenta creada",
            value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`,
            inline: true,
          },
          {
            name: "📅 Se unió al servidor",
            value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`,
            inline: true,
          },
          { name: "🎭 Roles", value: roles, inline: false },
          { name: "🎯 Actividades", value: actividadTexto, inline: false },
        );

      await interaction.reply({ embeds: [embedUser] });
    }

    // Comando /clear
    else if (interaction.commandName === "clear") {
      const amount = interaction.options.getInteger("cantidad");

      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.ManageMessages,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para borrar mensajes.",
          ephemeral: true,
        });
      }

      const {
        ActionRowBuilder,
        ButtonBuilder,
        ButtonStyle,
      } = require("discord.js");

      const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("confirm_clear")
          .setLabel("✅ Sí, borrar")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("cancel_clear")
          .setLabel("❌ Cancelar")
          .setStyle(ButtonStyle.Secondary),
      );

      const embed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("⚠️ Confirmar eliminación")
        .setDescription(
          `¿Estás seguro de borrar **${amount}** mensajes? Esta acción no se puede deshacer.`,
        )
        .setFooter({ text: "Tienes 30 segundos para responder" });

      await interaction.reply({
        embeds: [embed],
        components: [confirmRow],
        ephemeral: true,
      });

      const collector = interaction.channel.createMessageComponentCollector({
        componentType: 2, // button
        time: 30000,
        max: 1,
      });

      collector.on("collect", async (i) => {
        if (i.user.id !== interaction.user.id) {
          return i.reply({
            content: "⚠️ Solo quien ejecutó el comando puede confirmar.",
            ephemeral: true,
          });
        }

        if (i.customId === "confirm_clear") {
          try {
            const deleted = await interaction.channel.bulkDelete(amount, true);
            await i.update({
              content: `🧹 Se borraron ${deleted.size} mensajes.`,
              embeds: [],
              components: [],
            });
          } catch (error) {
            console.error(error);
            await i.update({
              content:
                "❌ No pude borrar los mensajes. Pueden tener más de 14 días o hay un error.",
              embeds: [],
              components: [],
            });
          }
        } else {
          await i.update({
            content: "❌ Cancelado. No se borraron mensajes.",
            embeds: [],
            components: [],
          });
        }
      });

      collector.on("end", (collected) => {
        if (collected.size === 0) {
          interaction.editReply({
            content: "⌛ Tiempo agotado. No se confirmó la eliminación.",
            embeds: [],
            components: [],
          });
        }
      });
    }

    // Comando /help
    else if (interaction.commandName === "help") {
      const embed = new EmbedBuilder()
        .setTitle("❓ Comandos disponibles")
        .setColor(0x7289da)
        .setDescription(
          `
📌 **Generales**
• **/help** - Muestra esta ayuda  
• **/info** - Muestra información del servidor  
• **/user [usuario]** - Muestra info de un usuario (o de ti si no pones usuario)  
• **/avatar [usuario]** - Muestra el avatar de un usuario  
• **/say <mensaje> [tipo] [imagen]** - El bot repite el mensaje (tipo: webhook o embed)  
• **/encuesta <pregunta> <opciones>** - Crea una encuesta (opciones separadas por comas)

🛠️ **Administración**
• **/clear <cantidad>** - Borra mensajes (requiere permisos)  
• **/mute <usuario> [duración]** - Silencia a un usuario (ej: 10m, 1h)  
• **/unmute <usuario>** - Quita el silencio a un usuario  
• **/move <origen> <destino>** - Mueve usuarios de un canal de voz a otro  
• **/voz_mute <canal>** - Silencia a usuarios específicos en un canal de voz  
• **/voz_unmute <canal>** - Quita el silencio a usuarios silenciados  
• **/move_user <origen> <destino>** - Mueve a usuarios específicos entre canales de voz

🎮 **Juegos**
• **/valorant_team <riot_id>** - Muestra los jugadores del equipo y enemigos en la última partida de Valorant

🌐 **Utilidades**
• **/traduce <texto> <origen> <destino>** - Traduce un texto entre dos idiomas

🎬 **Películas**
• **/pelicula <titulo>** - Muestra información y calificación de una película

🎭 **Roles**
• **/roles** - Lista los roles del servidor  
• **/rolinfo <rol>** - Muestra información detallada de un rol
        `,
        )
        .setFooter({ text: "Richyb0t - Tu bot en Discord" });

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // Comando /avatar
    else if (interaction.commandName === "avatar") {
      const user = interaction.options.getUser("usuario") || interaction.user;
      const avatarURL = user.displayAvatarURL({ dynamic: true, size: 1024 });

      const embed = new EmbedBuilder()
        .setTitle(`🖼 Avatar de ${user.tag}`)
        .setImage(avatarURL)
        .setColor(0x7289da);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel("📸 Ver Avatar HD")
          .setStyle(ButtonStyle.Link)
          .setURL(avatarURL),
      );

      await interaction.reply({ embeds: [embed], components: [row] });
    }

    // Comando /roles
    else if (interaction.commandName === "roles") {
      const roles =
        interaction.guild.roles.cache
          .filter((r) => r.name !== "@everyone")
          .sort((a, b) => b.position - a.position)
          .map((r) => `• ${r.name}`)
          .join("\n") || "No hay roles";

      const embed = new EmbedBuilder()
        .setTitle("📋 Roles del servidor")
        .setDescription(roles)
        .setColor(0x00ae86)
        .setFooter({
          text: `Total de roles: ${interaction.guild.roles.cache.size - 1}`,
        });

      await interaction.reply({ embeds: [embed] });
    }

    // Comando /rolinfo
    else if (interaction.commandName === "rolinfo") {
      const role = interaction.options.getRole("rol");
      if (!role) {
        return interaction.reply({
          content: "❌ No se encontró el rol especificado.",
          ephemeral: true,
        });
      }

      const membersWithRole = role.members;
      const onlineStatuses = ["online", "idle", "dnd"];
      const onlineMembersCount = membersWithRole.filter((member) => {
        const status = member.presence?.status || "offline";
        return onlineStatuses.includes(status);
      }).size;

      const permisos = role.permissions.toArray().join(", ") || "Ninguno";

      const embed = new EmbedBuilder()
        .setTitle(`📋 Información del rol: ${role.name}`)
        .setColor(role.color || 0x00ae86)
        .addFields(
          { name: "🆔 ID del rol", value: role.id, inline: true },
          {
            name: "🎨 Color",
            value: role.hexColor.toUpperCase(),
            inline: true,
          },
          {
            name: "👥 Miembros con este rol",
            value: `${membersWithRole.size}`,
            inline: true,
          },
          {
            name: "🟢 Miembros conectados",
            value: `${onlineMembersCount}`,
            inline: true,
          },
          {
            name: "🔐 Permisos",
            value:
              permisos.length > 1024
                ? permisos.slice(0, 1020) + "..."
                : permisos,
            inline: false,
          },
        )
        .setFooter({ text: `ID del servidor: ${interaction.guild.id}` });

      await interaction.reply({ embeds: [embed] });
    }

    // Comando /mute
    else if (interaction.commandName === "mute") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.ModerateMembers,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para silenciar usuarios.",
          ephemeral: true,
        });
      }

      const user = interaction.options.getMember("usuario");
      const duracion = interaction.options.getString("duracion") || "10m";
      if (!user)
        return interaction.reply({
          content: "❌ Usuario no encontrado.",
          ephemeral: true,
        });
      if (!user.moderatable)
        return interaction.reply({
          content: "❌ No puedo silenciar a este usuario.",
          ephemeral: true,
        });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("confirm_mute")
          .setLabel("✅ Silenciar")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("cancel_mute")
          .setLabel("❌ Cancelar")
          .setStyle(ButtonStyle.Secondary),
      );

      const embed = new EmbedBuilder()
        .setColor("Red")
        .setDescription(
          `¿Seguro que quieres silenciar a **${user.user.tag}** por **${duracion}**?`,
        );

      await interaction.reply({
        embeds: [embed],
        components: [row],
        ephemeral: true,
      });

      const collector = interaction.channel.createMessageComponentCollector({
        componentType: 2,
        time: 15000,
      });

      collector.on("collect", async (i) => {
        if (i.user.id !== interaction.user.id)
          return i.reply({
            content: "No puedes usar estos botones.",
            ephemeral: true,
          });
        if (i.customId === "confirm_mute") {
          const match = duracion.match(/(\d+)(s|m|h|d)/);
          const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
          const tiempoMs = match ? parseInt(match[1]) * mult[match[2]] : null;
          try {
            await user.timeout(tiempoMs, `Muteado por ${interaction.user.tag}`);
            await i.update({
              content: `🔇 ${user.user.tag} ha sido silenciado por ${duracion}.`,
              embeds: [],
              components: [],
            });
          } catch (e) {
            await i.update({
              content: "❌ No se pudo silenciar al usuario.",
              embeds: [],
              components: [],
            });
          }
        } else {
          await i.update({
            content: "❌ Cancelado.",
            embeds: [],
            components: [],
          });
        }
      });
    }

    // Comando /unmute
    else if (interaction.commandName === "unmute") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.ModerateMembers,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para desilenciar usuarios.",
          ephemeral: true,
        });
      }

      const user = interaction.options.getMember("usuario");
      if (!user)
        return interaction.reply({
          content: "❌ Usuario no encontrado.",
          ephemeral: true,
        });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("confirm_unmute")
          .setLabel("🔊 Desilenciar")
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId("cancel_unmute")
          .setLabel("❌ Cancelar")
          .setStyle(ButtonStyle.Secondary),
      );

      const embed = new EmbedBuilder()
        .setColor("Green")
        .setDescription(
          `¿Seguro que quieres quitar el silencio a **${user.user.tag}**?`,
        );

      await interaction.reply({
        embeds: [embed],
        components: [row],
        ephemeral: true,
      });

      const collector = interaction.channel.createMessageComponentCollector({
        componentType: 2,
        time: 15000,
      });

      collector.on("collect", async (i) => {
        if (i.user.id !== interaction.user.id)
          return i.reply({
            content: "No puedes usar estos botones.",
            ephemeral: true,
          });
        if (i.customId === "confirm_unmute") {
          try {
            await user.timeout(null, `Unmute por ${interaction.user.tag}`);
            await i.update({
              content: `🔊 ${user.user.tag} ha sido desilenciado.`,
              embeds: [],
              components: [],
            });
          } catch {
            await i.update({
              content: "❌ No se pudo desilenciar al usuario.",
              embeds: [],
              components: [],
            });
          }
        } else {
          await i.update({
            content: "❌ Cancelado.",
            embeds: [],
            components: [],
          });
        }
      });
    }

    // Comando /encuesta
    else if (interaction.commandName === "encuesta") {
      const pregunta = interaction.options.getString("pregunta");
      const opcionesRaw = interaction.options.getString("opciones");
      const opciones = opcionesRaw
        .split(",")
        .map((o) => o.trim())
        .filter((o) => o.length > 0)
        .slice(0, 10);

      if (opciones.length < 2) {
        return interaction.reply({
          content:
            "❌ Debes proporcionar al menos dos opciones separadas por comas.",
          ephemeral: true,
        });
      }

      const emojis = [
        "🔥",
        "💥",
        "🌟",
        "🎉",
        "✨",
        "🚀",
        "🎯",
        "💎",
        "⚡",
        "🍀",
      ];

      const descripcionOpciones = opciones
        .map((opt, i) => `${emojis[i]} — ${opt}`)
        .join("\n");

      const embed = new EmbedBuilder()
        .setTitle(`📊 Encuesta: ${pregunta}`)
        .setDescription(descripcionOpciones)
        .setColor(0x00ae86)
        .setFooter({ text: `Creada por ${interaction.user.tag}` })
        .setTimestamp();

      const message = await interaction.reply({
        embeds: [embed],
        fetchReply: true,
      });

      for (let i = 0; i < opciones.length; i++) {
        await message.react(emojis[i]);
      }
    }

    // Comando /say
    else if (interaction.commandName === "say") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.ManageMessages,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para usar este comando.",
          ephemeral: true,
        });
      }

      const mensaje = interaction.options.getString("mensaje");
      const tipo = interaction.options.getString("tipo") || "webhook";
      const imagen = interaction.options.getString("imagen");

      if (!mensaje)
        return interaction.reply({
          content: "❌ Debes escribir un mensaje.",
          ephemeral: true,
        });

      if (/@everyone|@here/.test(mensaje)) {
        return interaction.reply({
          content: "❌ No puedes mencionar a everyone o here.",
          ephemeral: true,
        });
      }

      const autoEmoji = (text) => {
        return text
          .replace(/(feliz|contento|alegre)/gi, "😄 $1")
          .replace(/(triste|llorando)/gi, "😢 $1")
          .replace(/(enojado|molesto)/gi, "😡 $1")
          .replace(/(lol|jaja|xd)/gi, "😂 $1")
          .replace(/(amor|te amo|❤️)/gi, "❤️ $1");
      };

      const mensajeConEmojis = autoEmoji(mensaje);

      if (tipo === "embed") {
        const embed = new EmbedBuilder()
          .setColor(0x00ae86)
          .setDescription(mensajeConEmojis)
          .setFooter({
            text: `Enviado por ${interaction.user.tag}`,
            iconURL: interaction.user.displayAvatarURL(),
          });

        if (imagen) embed.setImage(imagen);

        await interaction.reply({ embeds: [embed] });
      } else {
        let webhook;
        const webhooks = await interaction.channel.fetchWebhooks();
        webhook = webhooks.find((wh) => wh.name === "Richyb0tWebhook");

        if (!webhook) {
          webhook = await interaction.channel.createWebhook({
            name: "Richyb0tWebhook",
            avatar: client.user.displayAvatarURL(),
          });
        }

        await webhook.send({
          content: mensajeConEmojis,
          username: interaction.user.username,
          avatarURL: interaction.user.displayAvatarURL(),
          embeds: imagen
            ? [new EmbedBuilder().setImage(imagen).setColor(0x00ae86)]
            : [],
        });

        await interaction.reply({
          content: "📨 Mensaje enviado como webhook.",
          ephemeral: true,
        });
      }
    }

    // Comando /move
    else if (interaction.commandName === "move") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.MoveMembers,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para mover usuarios.",
          ephemeral: true,
        });
      }

      const canalOrigen = interaction.options.getChannel("origen");
      const canalDestino = interaction.options.getChannel("destino");

      if (!canalOrigen || !canalDestino) {
        return interaction.reply({
          content: "❌ Debes especificar ambos canales de voz.",
          ephemeral: true,
        });
      }

      if (canalOrigen.id === canalDestino.id) {
        return interaction.reply({
          content: "❌ El canal origen y destino no pueden ser el mismo.",
          ephemeral: true,
        });
      }

      // Validar tipos permitidos: canales de voz normales o escenarios (stage)
      const tiposValidos = [ChannelType.GuildVoice, ChannelType.GuildStageVoice];
      if (!tiposValidos.includes(canalOrigen.type) || !tiposValidos.includes(canalDestino.type)) {
        return interaction.reply({
          content: "❌ Ambos canales deben ser canales de voz normales o escenarios (stage).",
          ephemeral: true,
        });
      }
      const miembrosParaMover = canalOrigen.members;

      if (miembrosParaMover.size === 0) {
        return interaction.reply({
          content: `❌ No hay usuarios en el canal de voz **${canalOrigen.name}**.`,
          ephemeral: true,
        });
      }

      // Crear botones para confirmar o cancelar
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("confirm_move")
          .setLabel("✅ Confirmar mover")
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId("cancel_move")
          .setLabel("❌ Cancelar")
          .setStyle(ButtonStyle.Danger),
      );

      // Embed de confirmación
      const embedConfirm = new EmbedBuilder()
        .setColor(0x00ae86)
        .setTitle("Confirmar acción")
        .setDescription(
          `¿Quieres mover **${miembrosParaMover.size}** usuarios de **${canalOrigen.name}** a **${canalDestino.name}**?`,
        );

      await interaction.reply({
        embeds: [embedConfirm],
        components: [row],
        ephemeral: true,
      });

      const collector = interaction.channel.createMessageComponentCollector({
        componentType: 2, // botones
        time: 30000, // 30 segundos para responder
      });

      collector.on("collect", async (i) => {
        if (i.user.id !== interaction.user.id) {
          return i.reply({
            content: "❌ No puedes usar estos botones.",
            ephemeral: true,
          });
        }

        if (i.customId === "confirm_move") {
          collector.stop("confirmed");

          try {
            // Mover usuarios uno por uno (espera para evitar rate limits)
            for (const [_, member] of miembrosParaMover) {
              await member.voice.setChannel(canalDestino);
            }

            await i.update({
              content: `✅ Se movieron **${miembrosParaMover.size}** usuarios de **${canalOrigen.name}** a **${canalDestino.name}**.`,
              embeds: [],
              components: [],
            });
          } catch (error) {
            console.error(error);
            await i.update({
              content: "❌ Ocurrió un error moviendo a los usuarios.",
              embeds: [],
              components: [],
            });
          }
        } else if (i.customId === "cancel_move") {
          collector.stop("cancelled");
          await i.update({
            content: "❌ Acción cancelada.",
            embeds: [],
            components: [],
          });
        }
      });

      collector.on("end", async (_, reason) => {
        if (reason !== "confirmed" && reason !== "cancelled") {
          // Desactivar botones si se acabó el tiempo
          if (interaction.replied) {
            await interaction.editReply({
              content: "⌛ Tiempo para confirmar expirado.",
              embeds: [],
              components: [],
            });
          }
        }
      });
    }

    // Comando /recuerdame
    else if (interaction.commandName === "recuerdame") {
      const tiempo = interaction.options.getString("tiempo");
      const mensaje = interaction.options.getString("mensaje");

      const match = tiempo.match(/^(\d+)(s|m|h|d)$/);
      if (!match) {
        return interaction.reply({
          content:
            "❌ Formato inválido para el tiempo. Usa ejemplos: 10s, 5m, 1h, 1d.",
          ephemeral: true,
        });
      }

      const cantidad = parseInt(match[1]);
      const unidad = match[2];
      const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
      const tiempoMs = cantidad * multipliers[unidad];

      await interaction.reply({
        content: `⏰ Recordatorio configurado. Te avisaré en ${tiempo}.`,
        ephemeral: true,
      });

      setTimeout(async () => {
        const embed = new EmbedBuilder()
          .setColor(0x00ae86)
          .setTitle("⏰ ¡Recordatorio!")
          .setDescription(`> ${mensaje}`)
          .setFooter({
            text: `Recordado para ${interaction.user.tag}`,
            iconURL: interaction.user.displayAvatarURL(),
          });

        try {
          const dmMessage = await interaction.user.send({ embeds: [embed] });
          await dmMessage.react("✅");
        } catch {
          const channelMessage = await interaction.channel.send({
            content: `<@${interaction.user.id}>`,
            embeds: [embed],
          });
          await channelMessage.react("✅");
        }
      }, tiempoMs);
    }

    // Comando /voz_mute
    else if (interaction.commandName === "voz_mute") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.ModerateMembers,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para silenciar usuarios.",
          ephemeral: true,
        });
      }

      const voiceChannel = interaction.options.getChannel("canal");

      if (!voiceChannel || voiceChannel.type !== 2) {
        // 2 = GuildVoice
        return interaction.reply({
          content: "❌ Debes seleccionar un canal de voz válido.",
          ephemeral: true,
        });
      }

      const membersInChannel = voiceChannel.members;

      if (membersInChannel.size === 0) {
        return interaction.reply({
          content: `❌ No hay usuarios en el canal de voz **${voiceChannel.name}**.`,
          ephemeral: true,
        });
      }

      const options = membersInChannel.map((member) => ({
        label:
          member.user.username.length > 25
            ? member.user.username.slice(0, 22) + "..."
            : member.user.username,
        description: `ID: ${member.id}`,
        value: member.id,
      }));

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId("select_voz_mute")
        .setPlaceholder("Selecciona usuarios para silenciar")
        .setMinValues(1)
        .setMaxValues(Math.min(25, options.length))
        .addOptions(options);

      const row = new ActionRowBuilder().addComponents(selectMenu);

      await interaction.reply({
        content: `👥 Selecciona los usuarios del canal **${voiceChannel.name}** que quieres silenciar:`,
        components: [row],
        ephemeral: true,
      });

      const filter = (i) =>
        i.user.id === interaction.user.id && i.customId === "select_voz_mute";

      const collector = interaction.channel.createMessageComponentCollector({
        filter,
        componentType: 3,
        time: 30000,
        max: 1,
      });

      collector.on("collect", async (i) => {
        const selectedIds = i.values;
        const targets = membersInChannel.filter((member) =>
          selectedIds.includes(member.id),
        );

        if (targets.size === 0) {
          return i.update({
            content: "❌ No seleccionaste usuarios válidos.",
            components: [],
            ephemeral: true,
          });
        }

        const embedConfirm = new EmbedBuilder()
          .setTitle("🔇 Confirmar silencio")
          .setDescription(
            `¿Quieres silenciar a estos usuarios en **${voiceChannel.name}**?\n${targets.map((m) => `• ${m.user.tag}`).join("\n")}`,
          )
          .setColor(0xff0000);

        const rowConfirm = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("confirm_voz_mute")
            .setLabel("✅ Confirmar")
            .setStyle(ButtonStyle.Danger),
          new ButtonBuilder()
            .setCustomId("cancel_voz_mute")
            .setLabel("❌ Cancelar")
            .setStyle(ButtonStyle.Secondary),
        );

        await i.update({
          embeds: [embedConfirm],
          components: [rowConfirm],
          ephemeral: true,
        });

        const filterButtons = (btnInt) =>
          ["confirm_voz_mute", "cancel_voz_mute"].includes(btnInt.customId) &&
          btnInt.user.id === interaction.user.id;

        const buttonCollector =
          interaction.channel.createMessageComponentCollector({
            filter: filterButtons,
            componentType: 2,
            time: 15000,
            max: 1,
          });

        buttonCollector.on("collect", async (btnInt) => {
          if (btnInt.customId === "confirm_voz_mute") {
            try {
              for (const member of targets.values()) {
                if (!member.voice.serverMute) {
                  await member.voice.setMute(
                    true,
                    `Silenciado por ${interaction.user.tag} via comando voz_mute`,
                  );
                }
              }
              await btnInt.update({
                content: `🔇 Silencié a ${targets.size} usuario(s) en **${voiceChannel.name}**.`,
                embeds: [],
                components: [],
                ephemeral: true,
              });
            } catch (error) {
              console.error(error);
              await btnInt.update({
                content: "❌ Error al silenciar a los usuarios.",
                embeds: [],
                components: [],
                ephemeral: true,
              });
            }
          } else {
            await btnInt.update({
              content: "❌ Acción cancelada.",
              embeds: [],
              components: [],
              ephemeral: true,
            });
          }
        });

        buttonCollector.on("end", (collected) => {
          if (collected.size === 0) {
            interaction
              .editReply({
                content: "⌛ Tiempo agotado para confirmar.",
                embeds: [],
                components: [],
                ephemeral: true,
              })
              .catch(() => {});
          }
        });
      });

      collector.on("end", (collected) => {
        if (collected.size === 0) {
          interaction
            .editReply({
              content: "⌛ No seleccionaste usuarios a tiempo.",
              components: [],
              ephemeral: true,
            })
            .catch(() => {});
        }
      });
    }

    // Comando /voz_unmute
    else if (interaction.commandName === "voz_unmute") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.ModerateMembers,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para desilenciar usuarios.",
          ephemeral: true,
        });
      }

      const voiceChannel = interaction.options.getChannel("canal");

      if (!voiceChannel || voiceChannel.type !== 2) {
        // 2 = GuildVoice
        return interaction.reply({
          content: "❌ Debes seleccionar un canal de voz válido.",
          ephemeral: true,
        });
      }

      const membersInChannel = voiceChannel.members.filter(
        (m) => m.voice.serverMute,
      );

      if (membersInChannel.size === 0) {
        return interaction.reply({
          content: `❌ No hay usuarios silenciados en el canal de voz **${voiceChannel.name}**.`,
          ephemeral: true,
        });
      }

      const options = membersInChannel.map((member) => ({
        label:
          member.user.username.length > 25
            ? member.user.username.slice(0, 22) + "..."
            : member.user.username,
        description: `ID: ${member.id}`,
        value: member.id,
      }));

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId("select_voz_unmute")
        .setPlaceholder("Selecciona usuarios para desilenciar")
        .setMinValues(1)
        .setMaxValues(Math.min(25, options.length))
        .addOptions(options);

      const row = new ActionRowBuilder().addComponents(selectMenu);

      await interaction.reply({
        content: `👥 Selecciona los usuarios silenciados del canal **${voiceChannel.name}** que quieres desilenciar:`,
        components: [row],
        ephemeral: true,
      });

      const filter = (i) =>
        i.user.id === interaction.user.id && i.customId === "select_voz_unmute";

      const collector = interaction.channel.createMessageComponentCollector({
        filter,
        componentType: 3,
        time: 30000,
        max: 1,
      });

      collector.on("collect", async (i) => {
        const selectedIds = i.values;
        const targets = membersInChannel.filter((member) =>
          selectedIds.includes(member.id),
        );

        if (targets.size === 0) {
          return i.update({
            content: "❌ No seleccionaste usuarios válidos.",
            components: [],
            ephemeral: true,
          });
        }

        const embedConfirm = new EmbedBuilder()
          .setTitle("🔊 Confirmar desilenciar")
          .setDescription(
            `¿Quieres quitar el silencio a estos usuarios en **${voiceChannel.name}**?\n${targets.map((m) => `• ${m.user.tag}`).join("\n")}`,
          )
          .setColor(0x00ff00);

        const rowConfirm = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("confirm_voz_unmute")
            .setLabel("✅ Confirmar")
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId("cancel_voz_unmute")
            .setLabel("❌ Cancelar")
            .setStyle(ButtonStyle.Secondary),
        );

        await i.update({
          embeds: [embedConfirm],
          components: [rowConfirm],
          ephemeral: true,
        });

        const filterButtons = (btnInt) =>
          ["confirm_voz_unmute", "cancel_voz_unmute"].includes(
            btnInt.customId,
          ) && btnInt.user.id === interaction.user.id;

        const buttonCollector =
          interaction.channel.createMessageComponentCollector({
            filter: filterButtons,
            componentType: 2,
            time: 15000,
            max: 1,
          });

        buttonCollector.on("collect", async (btnInt) => {
          if (btnInt.customId === "confirm_voz_unmute") {
            try {
              for (const member of targets.values()) {
                if (member.voice.serverMute) {
                  await member.voice.setMute(
                    false,
                    `Desilenciado por ${interaction.user.tag} via comando voz_unmute`,
                  );
                }
              }
              await btnInt.update({
                content: `🔊 Quité el silencio a ${targets.size} usuario(s) en **${voiceChannel.name}**.`,
                embeds: [],
                components: [],
                ephemeral: true,
              });
            } catch (error) {
              console.error(error);
              await btnInt.update({
                content: "❌ Error al quitar el silencio a los usuarios.",
                embeds: [],
                components: [],
                ephemeral: true,
              });
            }
          } else {
            await btnInt.update({
              content: "❌ Acción cancelada.",
              embeds: [],
              components: [],
              ephemeral: true,
            });
          }
        });

        buttonCollector.on("end", (collected) => {
          if (collected.size === 0) {
            interaction
              .editReply({
                content: "⌛ Tiempo agotado para confirmar.",
                embeds: [],
                components: [],
                ephemeral: true,
              })
              .catch(() => {});
          }
        });
      });

      collector.on("end", (collected) => {
        if (collected.size === 0) {
          interaction
            .editReply({
              content: "⌛ No seleccionaste usuarios a tiempo.",
              components: [],
              ephemeral: true,
            })
            .catch(() => {});
        }
      });
    }

    // Comando /move_user
    else if (interaction.commandName === "move_user") {
      const canalOrigen = interaction.options.getChannel("origen");
      const canalDestino = interaction.options.getChannel("destino");

      if (
        !interaction.member.voice.channel &&
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.MoveMembers,
        )
      ) {
        return interaction.reply({
          content: "❌ No tienes permisos para mover usuarios.",
          ephemeral: true,
        });
      }

      const miembros = canalOrigen.members;
      if (miembros.size === 0) {
        return interaction.reply({
          content: "❌ No hay usuarios en el canal de origen.",
          ephemeral: true,
        });
      }

      const opciones = miembros.map((member) => ({
        label: member.user.username,
        value: member.id,
      }));

      const select = new StringSelectMenuBuilder()
        .setCustomId("mover_usuarios")
        .setPlaceholder("Selecciona los usuarios a mover")
        .setMinValues(1)
        .setMaxValues(opciones.length)
        .addOptions(opciones);

      const row = new ActionRowBuilder().addComponents(select);

      await interaction.reply({
        content: `Selecciona qué usuarios deseas mover de **${canalOrigen.name}** a **${canalDestino.name}**:`,
        components: [row],
        ephemeral: true,
      });

      // Guardamos los canales para usarlos después
      const filter = (i) =>
        i.customId === "mover_usuarios" && i.user.id === interaction.user.id;
      const collector = interaction.channel.createMessageComponentCollector({
        filter,
        time: 15_000,
        max: 1,
      });

      collector.on("collect", async (i) => {
        const seleccionados = i.values;

        let movidos = 0;
        for (const userId of seleccionados) {
          const member = await interaction.guild.members
            .fetch(userId)
            .catch(() => null);
          if (member?.voice.channel?.id === canalOrigen.id) {
            await member.voice.setChannel(canalDestino).catch(() => {});
            movidos++;
          }
        }

        await i.update({
          content: `✅ Se movieron **${movidos}** usuarios a **${canalDestino.name}**.`,
          components: [],
        });
      });

      collector.on("end", (collected) => {
        if (collected.size === 0) {
          interaction.editReply({
            content: "⌛ No seleccionaste usuarios a tiempo.",
            components: [],
          });
        }
      });
    }

    // Comando /valorant_team
    else if (interaction.commandName === "valorant_team") {
      const riotId = interaction.options.getString("riot_id");
      const [name, tag] = riotId.split("#");

      if (!name || !tag) {
        return interaction.reply({
          content: "❌ Usa el formato correcto: Nombre#TAG",
          ephemeral: true,
        });
      }

      try {
        const res = await fetch(
          `https://public-api.tracker.gg/v2/valorant/standard/matches/riot/${name}/${tag}`,
          {
            headers: { "TRN-Api-Key": TRACKER_API_KEY },
          },
        );

        if (!res.ok) {
          return interaction.reply({
            content: `❌ Error al obtener datos: ${res.status} ${res.statusText}`,
            ephemeral: true,
          });
        }

        const data = await res.json();

        if (!data.data || data.data.matches.length === 0) {
          return interaction.reply({
            content: "❌ No se encontraron partidas para ese Riot ID.",
            ephemeral: true,
          });
        }

        const lastMatch = data.data.matches[0];
        const players = lastMatch.teams.flatMap((team) => team.players);

        // Buscar al jugador principal y separar equipos
        const jugadorPrincipal = players.find(
          (p) =>
            p.platformUserHandle.toLowerCase() === name.toLowerCase() &&
            p.platformUserIdentifier.toLowerCase().includes(tag.toLowerCase()),
        );

        if (!jugadorPrincipal) {
          return interaction.reply({
            content: "❌ No se pudo identificar al jugador en la partida.",
            ephemeral: true,
          });
        }

        const equipoPropio = players.filter(
          (p) => p.team === jugadorPrincipal.team,
        );
        const equipoEnemigo = players.filter(
          (p) => p.team !== jugadorPrincipal.team,
        );

        const listaAliados = equipoPropio
          .map((p) => `🟢 ${p.platformUserHandle}`)
          .join("\n");
        const listaEnemigos = equipoEnemigo
          .map((p) => `🔴 ${p.platformUserHandle}`)
          .join("\n");

        const embed = new EmbedBuilder()
          .setTitle(`🎮 Equipos de la última partida`)
          .setDescription(
            `**Jugador:** ${jugadorPrincipal.platformUserHandle}\n**Mapa:** ${lastMatch.map}`,
          )
          .addFields(
            {
              name: "👥 Tu equipo",
              value: listaAliados || "N/A",
              inline: true,
            },
            {
              name: "🛡️ Enemigos",
              value: listaEnemigos || "N/A",
              inline: true,
            },
          )
          .setColor(0xff4655)
          .setFooter({ text: "Datos de la última partida" });

        await interaction.reply({ embeds: [embed] });
      } catch (error) {
        console.error(error);
        interaction.reply({
          content: "❌ Error al obtener los datos.",
          ephemeral: true,
        });
      }
    }

    // Comando /traduce
    else if (interaction.commandName === "traduce") {
      const texto = interaction.options.getString("texto");
      const sourceLang = interaction.options.getString("origen");
      const targetLang = interaction.options.getString("destino");

      if (sourceLang === targetLang) {
        return interaction.reply(
          "⚠️ El idioma de origen y destino no pueden ser iguales.",
        );
      }

      await interaction.deferReply();

      try {
        const encodedText = encodeURIComponent(texto);
        const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${sourceLang}|${targetLang}`;

        const res = await fetch(url);
        const data = await res.json();

        const traducido = data?.responseData?.translatedText;

        if (!traducido || traducido.toLowerCase() === texto.toLowerCase()) {
          return interaction.editReply("❌ No se pudo traducir el texto.");
        }

        const embed = new EmbedBuilder()
          .setTitle("🌍 Traducción de Texto")
          .setColor("#00AAFF")
          .addFields(
            {
              name: `📌 Texto original (${sourceLang.toUpperCase()})`,
              value: `> ${texto}`,
            },
            {
              name: `🔁 Traducción (${targetLang.toUpperCase()})`,
              value: `> ${traducido}`,
            },
            {
              name: "🌐 Idiomas",
              value: `**Origen:** ${sourceLang.toUpperCase()} → **Destino:** ${targetLang.toUpperCase()}`,
            },
          )
          .setFooter({ text: "Powered by MyMemory Translate" });

        await interaction.editReply({ embeds: [embed] });
      } catch (error) {
        console.error("❌ Error al traducir:", error);
        await interaction.editReply("❌ Error al traducir el texto.");
      }
    }

    // Comando /pelicula
    else if (interaction.commandName === "pelicula") {
      const titulo = interaction.options.getString("titulo");
      await interaction.deferReply();

      try {
        const apiKey = process.env.TMDB_API_KEY;
        const searchUrl = `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&language=es-ES&query=${encodeURIComponent(titulo)}`;

        const res = await fetch(searchUrl);
        const data = await res.json();

        if (!data.results || data.results.length === 0) {
          return interaction.editReply(
            `❌ No encontré películas para: **${titulo}**`,
          );
        }

        const results = data.results.slice(0, 5);

        // Base URL para imágenes
        const baseImg = "https://image.tmdb.org/t/p/w200";

        // Crear embeds para cada opción
        const embeds = results.map((movie) => {
          return new EmbedBuilder()
            .setTitle(movie.title)
            .setDescription(
              movie.release_date
                ? movie.release_date.slice(0, 4)
                : "Año no disponible",
            )
            .setThumbnail(
              movie.poster_path ? baseImg + movie.poster_path : null,
            )
            .setColor("#00AAFF");
        });

        // Botones para seleccionar
        const row = new ActionRowBuilder();
        results.forEach((movie) => {
          row.addComponents(
            new ButtonBuilder()
              .setCustomId(`tmdb_${movie.id}`)
              .setLabel(
                movie.title.length > 20
                  ? movie.title.slice(0, 17) + "..."
                  : movie.title,
              )
              .setStyle(ButtonStyle.Primary),
          );
        });

        await interaction.editReply({ embeds, components: [row] });

        const filter = (i) => i.user.id === interaction.user.id;
        const collector = interaction.channel.createMessageComponentCollector({
          filter,
          time: 30000,
          max: 1,
        });

        collector.on("collect", async (i) => {
          if (!i.isButton()) return;

          const movieId = i.customId.split("_")[1];
          const detailsUrl = `https://api.themoviedb.org/3/movie/${movieId}?api_key=${apiKey}&language=es-ES`;

          const res2 = await fetch(detailsUrl);
          const movieDetails = await res2.json();

          const embedDetail = new EmbedBuilder()
            .setTitle(movieDetails.title)
            .setDescription(
              movieDetails.overview || "Sin descripción disponible.",
            )
            .setThumbnail(
              movieDetails.poster_path
                ? baseImg + movieDetails.poster_path
                : null,
            )
            .addFields(
              {
                name: "Año",
                value: movieDetails.release_date
                  ? movieDetails.release_date.slice(0, 4)
                  : "N/A",
                inline: true,
              },
              {
                name: "Duración",
                value: movieDetails.runtime
                  ? `${movieDetails.runtime} min`
                  : "N/A",
                inline: true,
              },
              {
                name: "Género",
                value:
                  movieDetails.genres && movieDetails.genres.length > 0
                    ? movieDetails.genres.map((g) => g.name).join(", ")
                    : "N/A",
                inline: true,
              },
              {
                name: "Popularidad",
                value: movieDetails.popularity
                  ? movieDetails.popularity.toFixed(1)
                  : "N/A",
                inline: true,
              },
              {
                name: "⭐ Puntuación de usuarios",
                value: movieDetails.vote_average
                  ? `${movieDetails.vote_average.toFixed(1)} / 10`
                  : "N/A",
                inline: true,
              },
              {
                name: "Idioma Original",
                value: movieDetails.original_language || "N/A",
                inline: true,
              },
            )
            .setColor("#00AAFF");

          await i.update({
            content: null,
            embeds: [embedDetail],
            components: [],
          });
        });

        collector.on("end", (collected) => {
          if (collected.size === 0) {
            interaction.editReply({
              content: "⏰ Tiempo para seleccionar opción terminado.",
              components: [],
            });
          }
        });
      } catch (error) {
        console.error(error);
        interaction.editReply("❌ Error buscando películas.");
      }
    }
    
  } catch (error) {
    console.error("Error al ejecutar comando:", error);
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: "❌ Ocurrió un error ejecutando el comando.",
        ephemeral: true,
      });
    } else {
      await interaction.reply({
        content: "❌ Ocurrió un error ejecutando el comando.",
        ephemeral: true,
      });
    }
  }
});

client.login(process.env.TOKEN);

const commands = [
  new SlashCommandBuilder()
    .setName("info")
    .setDescription("Muestra información del servidor"),

  new SlashCommandBuilder()
    .setName("user")
    .setDescription("Muestra información de un usuario")
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("Usuario a consultar")
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Borra mensajes del canal")
    .addIntegerOption((option) =>
      option
        .setName("cantidad")
        .setDescription("Cantidad de mensajes a borrar (máx 100)")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100),
    ),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Muestra la lista de comandos disponibles"),

  new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Muestra el avatar de un usuario")
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("Usuario a consultar")
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("roles")
    .setDescription("Lista los roles disponibles en el servidor"),

  new SlashCommandBuilder()
    .setName("rolinfo")
    .setDescription("Muestra información detallada de un rol")
    .addRoleOption((option) =>
      option.setName("rol").setDescription("Rol a consultar").setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Silencia a un usuario")
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("Usuario a silenciar")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("duracion")
        .setDescription("Duración del mute (ej: 10m, 1h)")
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Quita el silencio a un usuario")
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("Usuario a desilenciar")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("encuesta")
    .setDescription("Crea una encuesta")
    .addStringOption((option) =>
      option
        .setName("pregunta")
        .setDescription("Pregunta de la encuesta")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("opciones")
        .setDescription("Opciones separadas por comas (máx 10)")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("say")
    .setDescription("El bot repite el mensaje")
    .addStringOption((option) =>
      option
        .setName("mensaje")
        .setDescription("Mensaje a repetir")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("tipo")
        .setDescription("Tipo de mensaje: webhook o embed")
        .setRequired(false)
        .addChoices(
          { name: "webhook", value: "webhook" },
          { name: "embed", value: "embed" },
        ),
    )
    .addStringOption((option) =>
      option
        .setName("imagen")
        .setDescription("URL de imagen para embed (opcional)")
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("move")
    .setDescription("Mueve usuarios de un canal de voz a otro")
    .addChannelOption((option) =>
      option
        .setName("origen")
        .setDescription("Canal de voz origen")
        .setRequired(true)
      .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice),
    )
    .addChannelOption((option) =>
      option
        .setName("destino")
        .setDescription("Canal de voz destino")
        .setRequired(true)
      .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice),
    ),
  new SlashCommandBuilder()
    .setName("recuerdame")
    .setDescription("Te manda un recordatorio después de un tiempo")
    .addStringOption((option) =>
      option
        .setName("tiempo")
        .setDescription("Tiempo para el recordatorio (ej: 10s,   5m, 1h, 1d)")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("mensaje")
        .setDescription("Mensaje del recordatorio")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("voz_mute")
    .setDescription("Silencia usuarios en un canal de voz específico")
    .addChannelOption((option) =>
      option
        .setName("canal")
        .setDescription("Canal de voz donde silenciar")
        .setRequired(true)
        .addChannelTypes(2),
    ),

  new SlashCommandBuilder()
    .setName("voz_unmute")
    .setDescription(
      "Quita el silencio a usuarios en un canal de voz específico",
    )
    .addChannelOption((option) =>
      option
        .setName("canal")
        .setDescription("Canal de voz donde desilenciar")
        .setRequired(true)
        .addChannelTypes(2),
    ),

  new SlashCommandBuilder()
    .setName("move_user")
    .setDescription("Mueve usuarios seleccionados de un canal de voz a otro")
    .addChannelOption((option) =>
      option
        .setName("origen")
        .setDescription("Canal de voz de origen")
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice),
    )
    .addChannelOption((option) =>
      option
        .setName("destino")
        .setDescription("Canal de voz de destino")
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice),
    ),

  new SlashCommandBuilder()
    .setName("valorant_team")
    .setDescription(
      "Muestra los jugadores del equipo y enemigos en la última partida de Valorant",
    )
    .addStringOption((option) =>
      option
        .setName("riot_id")
        .setDescription("Tu Riot ID (ej: Nombre#TAG)")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("traduce")
    .setDescription("Traduce un texto entre dos idiomas")
    .addStringOption((option) =>
      option
        .setName("texto")
        .setDescription("Texto que deseas traducir")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("origen")
        .setDescription("Idioma de origen")
        .setRequired(true)
        .addChoices(...idiomas),
    )
    .addStringOption((option) =>
      option
        .setName("destino")
        .setDescription("Idioma destino")
        .setRequired(true)
        .addChoices(...idiomas),
    ),

  new SlashCommandBuilder()
    .setName("pelicula")
    .setDescription("Muestra información y calificación de una película")
    .addStringOption((option) =>
      option
        .setName("titulo")
        .setDescription("Título de la película")
        .setRequired(true),
    ),
].map((cmd) => cmd.toJSON());

module.exports = commands;

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID,
      ),
      { body: commands },
    );
    console.log("✅ Slash commands registrados!");
  } catch (error) {
    console.error("Error registrando comandos:", error);
  }
})();
