const db = require("../models");
const user = db.user;
const role = db.role;
const crypto = require("crypto");
const { hashPassword } = require("../services/password");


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

exports.updateAdmin = async (req, res) => {


    user.findAll({ where: { username: req.body.username } })
    .then(async (checkuser) => {
      
      if (checkuser.length > 1) {
        res.status(400).send({
          status: 400,
          message: "Failed! Username is already in use!"
        });
        return;
      }
  
      const id = req.params.id;
    // Only these fields may change; a new password is hashed, an empty one is ignored.
    const data = {};
    if (req.body.username !== undefined) data.username = req.body.username;
    if (req.body.name !== undefined) data.name = req.body.name;
    if (req.body.password && String(req.body.password).trim() !== "") data.password = await hashPassword(req.body.password);
    user.update(data, {
        where: { id: id }
    })
        .then(num => {
            if (num == 1) {
                res.send({
                    message: "Admin was updated successfully."
                });
            } else {
                res.send({
                    message: `Cannot update Admin with id=${id}. Maybe Question was not found or req.body is empty!`
                });
            }
        })
        .catch(err => {
            res.status(500).send({
                message: "Error updating Admin with id=" + id
            });
        });
      
    });

    
}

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