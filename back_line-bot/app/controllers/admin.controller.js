const db = require("../models");
const user = db.user;
const role = db.role;
const crypto = require("crypto");
const { hashPassword, verifyPassword } = require("../services/password");


exports.getAllAdmin = async (req, res) => {
    role.findByPk(2, {
        include: [
            {
                model: user,
                as: 'users',
                attributes: { exclude: ["password"] },
                through: {
                    attributes: [],
                }
            }
        ]
    })
        .then(data => {
            res.send(data);
        }).catch(err => {
            res.status(500).send({
                message:
                    err.message || "Some error occurred while retrieving Admin."
            });
        });
}

exports.getOneAdmin = (req, res) => {
    const id = req.params.id;
    user.findOne({ attributes: { exclude: ["password"] }, where: { id: id } })
        .then(user => {
            res.status(200).send({ user });
        })
        .catch(err => {
            res.status(500).send({
                message:
                    err.message || "Some error occurred while retrieving Admin."
            });
        });

}

// Changes the signed-in operator's own account (the id in the URL is ignored). The current password is
// checked here, on the server; a blank new password keeps the old one.
exports.updateAdmin = async (req, res) => {
    const { name, username, currentPassword, newPassword } = req.body || {};
    const login = String(username ?? "").trim();
    if (!login) return res.status(400).send({ message: "Username is required", code: "USERNAME_REQUIRED" });
    if (newPassword && String(newPassword).length < 8) {
        return res.status(400).send({ message: "The new password needs at least 8 characters", code: "PASSWORD_TOO_SHORT" });
    }
    try {
        const me = await user.findByPk(req.userId, { attributes: ["id", "password"] });
        if (!me) return res.status(404).send({ message: "Admin not found" });
        const check = await verifyPassword(currentPassword, me.password);
        if (!check.ok) return res.status(401).send({ message: "The current password is incorrect", code: "WRONG_PASSWORD" });
        const taken = await user.findOne({ attributes: ["id"], where: { username: login, id: { [db.Sequelize.Op.ne]: me.id } } });
        if (taken) return res.status(400).send({ message: "Username is already in use", code: "USERNAME_TAKEN" });

        const data = { username: login };
        if (name !== undefined) data.name = name;
        if (newPassword) data.password = await hashPassword(newPassword);
        await user.update(data, { where: { id: me.id } });
        res.send({ message: "Admin was updated successfully." });
    } catch (err) {
        res.status(500).send({ message: "Error updating the account" });
    }
};

exports.deleteAdmin = (req, res) => {
    const id = req.params.id;

    // user.findOne({
    //     where: {
    //       id: id
    //     }
    //   }).then(data=>{
    //     data.getRoles().then(roles => {
    //         if(roles[0].name=="mod"){
    //           return  res.status(500).send({
    //                 message: "Could not delete SuperAdmin with id=" + id
    //               });
    //         }
          
    //       });
    //   });
    user.destroy({
      where: { id: id }
    })
      .then(() => {
        res.status(200).send({
          message: "Admin was deleted successfully!"
        });
      })
      .catch(err => {
        res.status(500).send({
          message: "Could not delete Admin with id=" + id
        });
      });
  };

  exports.genHMAC=async(req,res)=>{
    try {
        const key = 'F6nEPyDDf6HmGk4XzgEe49FX';
        const message = req.body.message;
      
        if (!message) {
          return res.status(400).json({ error: "Message is required" });
        }
      
        const hash = crypto.createHmac('sha256', key).update(message).digest('hex');
        res.json({ hash });
    } catch (error) {
        console.log(error.message);
        
    }

}