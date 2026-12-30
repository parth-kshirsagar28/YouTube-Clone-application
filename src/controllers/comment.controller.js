import mongoose from "mongoose"
import {Comment} from "../models/comment.model.js"
import {Video} from "../models/video.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getVideoComments = asyncHandler(async (req, res) => {
    //TODO: get all comments for a video
    const {videoId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, "invalid video id")
    }

    if(!await Video.exists({ _id: videoId })){
        throw new ApiError(404, "video does not exist")
    }

    const pageNumber = Math.max(1, Number(page))
    const limitNumber = Math.min(100, Math.max(1, Number(limit)))

    const skip = (pageNumber - 1) * limitNumber

    const comments = await Comment.aggregate([
        {
            $match:{
                video: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $sort:{
                createdAt: -1
            }
        },
        {
            $skip: skip
        },
        {
            $limit: limitNumber
        },
        {
            $lookup:{
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline:[
                    {
                        $project:{
                            username: 1,
                            avatar: 1
                        }
                    }
                ]

            }
        },
        {
            $unwind: "$owner"
        }
    ])

    const totalComments = await Comment.countDocuments({
        video: videoId
    })

    const totalPages = Math.ceil(totalComments / limitNumber)

    return res
            .status(200)
            .json(
                new ApiResponse(200, {
                    comments,
                    totalComments,
                    totalPages,
                    currentPage: pageNumber,
                    limit: limitNumber
                }, "video comments fetched successfully")
            )

})

const addComment = asyncHandler(async (req, res) => {
    // TODO: add a comment to a video
    //get content from req.body
    //get videoId from req.params
    //get user from req.user
    //use validations
    //create comment
    // fetch res


    const {content} = req.body
    const {videoId} = req.params

    if(!content?.trim()){
        throw new ApiError(400, "comment cannot be empty")
    }

    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, "invalid video id")
    }

    if (!await Video.exists({ _id: videoId })){
        throw new ApiError(404, "video does not exist")
    }

    const comment = await Comment.create({
        content: content.trim(),
        owner: req.user?._id,
        video: videoId
    })

    if(!comment){
        throw new ApiError(500, "error while creating comment")
    }

    return res
            .status(201)
            .json(
                new ApiResponse(201, comment, "comment registered successfully")
            )
})

const updateComment = asyncHandler(async (req, res) => {
    // TODO: update a comment
    const {commentId} = req.params
    const {content} = req.body

    if(!mongoose.Types.ObjectId.isValid(commentId)){
        throw new ApiError(400, "invalid comment id")
    }

    if (!await Comment.exists({ _id: commentId })){
        throw new ApiError(404, "comment does not exist")
    }

    if(!content?.trim()){
        throw new ApiError(400, "comment cannot be empty")
    }


    const comment = await Comment.findOneAndUpdate(
        {
            _id: commentId,
            owner: req.user._id
            
        },
        {
            $set:{
                content: content.trim(),
            }
        },
        {
            new: true,
            runValidators: true
        }
    )

    if (!comment){
        throw new ApiError(404, "comment not found or you are not authorized to update it")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, comment, "comment updated successfully")
            )

})

const deleteComment = asyncHandler(async (req, res) => {
    // TODO: delete a comment
    const {commentId} = req.params

    if(!mongoose.Types.ObjectId.isValid(commentId)){
        throw new ApiError(400, "invalid comment id")
    }

    const deleteComment = await Comment.deleteOne({
        _id: commentId,
        owner: req.user?._id
    })

    if (deleteComment.deletedCount === 0) {
        throw new ApiError(404, "comment does not exist or user is not authorized to delete comment")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, {}, "comment deleted successfully")
            )
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    }